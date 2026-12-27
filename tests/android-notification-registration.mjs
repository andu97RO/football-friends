import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// Run the actual registration module, stubbing the native OS and network
// boundaries that cannot be invoked in a Node/CI process.
const source = ts.transpileModule(
  readFileSync(new URL('../lib/notifications.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }
).outputText;

function runtime({ platform = 'android', status = 'undetermined', decision = 'granted' } = {}) {
  const calls = [];
  let channelReady = false;
  const notificationApi = {
    AndroidImportance: { MAX: 5 },
    SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
    async setNotificationChannelAsync(id, options) {
      assert.equal(id, 'default');
      assert.equal(options.importance, 5);
      channelReady = true;
      calls.push('channel');
    },
    async getPermissionsAsync() {
      calls.push('check-permission');
      return { status, granted: status === 'granted', canAskAgain: true, expires: 'never' };
    },
    async requestPermissionsAsync() {
      calls.push('request-permission');
      // Android 13+ requires at least one channel before the OS can show
      // the notification permission prompt. Model that failure explicitly.
      const granted = decision === 'granted' && (platform !== 'android' || channelReady);
      return { status: granted ? 'granted' : 'denied', granted, canAskAgain: true, expires: 'never' };
    },
    async getExpoPushTokenAsync(options) {
      assert.equal(options.projectId, 'test-project');
      if (platform === 'android' && !channelReady) throw new Error('Android notification channel missing');
      calls.push('get-token');
      return { type: 'expo', data: 'ExponentPushToken[test-device]' };
    },
    async scheduleNotificationAsync(options) {
      assert.equal(options.content.sound, 'default');
      calls.push('schedule-local');
      return 'local-test-id';
    },
  };
  const adapters = {
    'expo-notifications': notificationApi,
    'expo-constants': { expoConfig: { extra: { eas: { projectId: 'test-project' } } } },
    'expo-device': { isDevice: true },
    'react-native': { Platform: { OS: platform } },
    './supabase': { supabase: {
      from(table) {
        assert.equal(table, 'profile');
        return { update(values) {
          assert.equal(values.push_token, 'ExponentPushToken[test-device]');
          return { async eq(column, user) {
            assert.equal(column, 'user_id');
            assert.equal(user, 'test-user');
            calls.push('save-token');
            return { data: null, error: null };
          } };
        } };
      },
    } },
  };
  const exports = {};
  runInNewContext(source, {
    exports, require(name) {
      assert.ok(name in adapters, 'Unexpected dependency: ' + name);
      return adapters[name];
    },
    console: { log() {}, error() {} },
  });
  return { calls, ...exports };
}

{
  const app = runtime();
  assert.equal(await app.registerForPushNotificationsAsync('test-user'), 'ExponentPushToken[test-device]',
    'First install must create the Android channel before asking for permission and obtaining a token');
  assert.deepEqual(app.calls, ['channel', 'check-permission', 'request-permission', 'get-token', 'save-token']);
}
{
  const app = runtime({ status: 'granted' });
  assert.equal(await app.registerForPushNotificationsAsync('test-user'), 'ExponentPushToken[test-device]');
  assert.deepEqual(app.calls, ['channel', 'check-permission', 'get-token', 'save-token']);
}
{
  const app = runtime({ decision: 'denied' });
  assert.equal(await app.registerForPushNotificationsAsync('test-user'), null);
  assert.deepEqual(app.calls, ['channel', 'check-permission', 'request-permission']);
}
{
  const app = runtime();
  const result = await app.scheduleLocalTestNotificationAsync();
  assert.equal(result.success, true);
  assert.deepEqual(app.calls, ['channel', 'check-permission', 'request-permission', 'schedule-local']);
}
{
  const app = runtime({ platform: 'ios' });
  assert.equal(await app.registerForPushNotificationsAsync('test-user'), 'ExponentPushToken[test-device]');
  assert.deepEqual(app.calls, ['check-permission', 'request-permission', 'get-token', 'save-token']);
}
console.log('Android notification channel, first permission prompt and push token registration verified');
