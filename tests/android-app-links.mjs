import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { expo } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
const filters = expo.android.intentFilters.filter((filter) => filter.autoVerify);
assert.ok(filters.length, 'At least one Android App Links filter is required');
for (const filter of filters) {
  const schemes = filter.data.flatMap(({ scheme }) => scheme ? [scheme] : []);
  assert.ok(schemes.every((scheme) => ['http', 'https'].includes(scheme)),
    'Android autoVerify filters must contain only web schemes');
  assert.ok(schemes.includes('http') && schemes.includes('https'),
    'Verified Android App Links must declare HTTP and HTTPS');
  assert.ok(filter.data.some(({ host }) => host === 'football-friends-seven.vercel.app'),
    'Verified Android App Links must target the invitation host');
}
assert.equal(expo.scheme, 'footballfriends', 'Expo must retain the custom auth callback scheme');
console.log('Android App Links configuration separates web verification from the custom auth scheme');
