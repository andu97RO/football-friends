# Native release checklist: everything you still need to do

Written 15 November 2026 for the app owner. This is the list of accounts, keys
and settings that only you can create, in the order to do them. The code side is
finished in [PR #21](https://github.com/andu97RO/football-friends/pull/21)
(Expo SDK 58, Sign in with Apple, store config; all CI checks green).
[DEPLOYMENT.md](DEPLOYMENT.md#native-deployment-eas) has the same steps in
shorter, reference form.

Store consoles change their menus often. Where a menu name here differs from
what you see, look for the closest match; the task itself is the same.

## Summary

| # | Part | Where | Cost | Waiting time |
| --- | --- | --- | --- | --- |
| 0 | Merge PR #21, set up your computer | GitHub, terminal | free | none |
| 1 | Apple Developer account | developer.apple.com | 99 USD/year | usually 1–2 days for approval |
| 2 | Google Play developer account | play.google.com/console | 25 USD once | a few days for identity verification |
| 3 | Expo account and EAS project | expo.dev, terminal | free plan is enough to start | none |
| 4 | Firebase project (Android push) | console.firebase.google.com | free | none |
| 5 | Supabase settings | supabase.com dashboard | free | none |
| 6 | Apple: app record, trader status, first build, TestFlight | App Store Connect, terminal | – | ~30 min per build |
| 7 | Android: first build, Play Console app, internal test | Play Console, terminal | – | ~20 min per build |
| 8 | Link files and Vercel protection | repository, Vercel | – | none |
| 9 | Test on real phones | your phones | – | – |
| 10 | Store listings | both consoles | – | – |
| 11 | Submit iOS for review | App Store Connect | – | usually 1–3 days |
| 12 | Android closed test, then production | Play Console | – | **14 days** + up to 7 days review |

**Start today, because they have waiting times:** Part 1 (Apple approval),
Part 2 (Google verification) and finding **12 people with Android phones** for
Part 12.

## What you need to have

- A computer (Windows, macOS or Linux) with [Node.js 22](https://nodejs.org) and git. No Mac is needed: the apps are built on Expo's servers.
- An iPhone and an Android phone for testing. Google also asks personal accounts to verify an Android device.
- A government photo ID (ID card or passport) and a payment card.
- Your legal name exactly as on the ID. Both stores show it publicly as the seller/developer for an individual account.
- 12 friends with Android phones and Google accounts, willing to install a test version and keep it for 14 days.

## Part 0: Merge the code and set up your computer

1. Open [PR #21](https://github.com/andu97RO/football-friends/pull/21) and merge it. Vercel then deploys the upgraded web app (still behind its login protection).
2. On your computer:
   ```bash
   git clone https://github.com/andu97RO/football-friends.git   # or: git checkout main && git pull
   cd football-friends
   npm ci
   npm install -g eas-cli
   ```

Run every `eas ...` command in this document from the `football-friends` folder.

## Part 1: Apple Developer account

1. **Apple Account.** Use your existing Apple Account or create one at https://account.apple.com. Turn on two-factor authentication (required). The name on the account must be your legal name, not a nickname or a company name; a mismatch delays approval.
2. **Enrol.** Either:
   - on an iPhone, iPad or Mac: install the **Apple Developer** app → *Account* → *Enroll Now*. It asks you to photograph your ID. This is usually the fastest route; or
   - in a browser: https://developer.apple.com/programs/enroll/ → *Start Your Enrollment*.
3. **Entity type:** choose **Individual / Sole Proprietor**. (*Organization* needs a registered company and a D-U-N-S number, and takes longer.)
4. Accept the licence agreement and pay the yearly fee (99 USD or the local equivalent). It renews every year; if it lapses, the app leaves the App Store.
5. Wait for the confirmation email. Individual enrolments are usually approved within about two days.
6. **Write down your Team ID:** https://developer.apple.com/account → *Membership details* → **Team ID** (10 letters and digits). You need it in Part 8.

You don't need to create certificates or keys by hand. EAS does that in Part 6.

## Part 2: Google Play developer account

1. Go to https://play.google.com/console/signup with the Google account you want to own the app.
2. Account type: **Yourself** (personal). An *Organization* account skips the 12-tester rule in Part 12, but needs a registered company and a D-U-N-S number.
3. Fill in:
   - **Developer name**: shown publicly on Google Play, for example your name or "Football Friends".
   - **Payments profile**: your legal name and address.
   - **Contact email and phone**: you confirm both with a one-time code. Keep them working; Google re-checks them.
4. Pay the one-time 25 USD registration fee.
5. **Verify your identity:** upload the photo ID when Play Console asks.
6. **Verify an Android device:** install the **Google Play Console** app on an Android phone, sign in with the same account and follow the prompt.
7. Wait until Play Console shows the account as verified. You can't publish before that.

## Part 3: Expo account and EAS project

1. Create a free account at https://expo.dev/signup.
2. In the project folder:
   ```bash
   eas login
   eas init
   ```
   `eas init` creates the project on expo.dev and writes its ID into `app.json` (`expo.extra.eas.projectId`).
3. **Commit and push that change.** Push notifications don't work without the project ID.
   ```bash
   git add app.json && git commit -m "Add EAS project ID" && git push
   ```
4. Add the app's public settings to EAS. They are built into the app, the same way as on Vercel. Find the anon key in Supabase → *Project Settings* → *API keys* (or copy it from Vercel's environment variables).
   ```bash
   for ENV in production preview development; do
     eas env:create --environment $ENV --name EXPO_PUBLIC_SUPABASE_URL      --value https://exqtxouswbcunrgxftzr.supabase.co   --visibility plaintext
     eas env:create --environment $ENV --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value PASTE_ANON_KEY_HERE                       --visibility sensitive
     eas env:create --environment $ENV --name EXPO_PUBLIC_APP_SCHEME        --value footballfriends                           --visibility plaintext
     eas env:create --environment $ENV --name EXPO_PUBLIC_TIMEZONE          --value Europe/Bucharest                          --visibility plaintext
     eas env:create --environment $ENV --name EXPO_PUBLIC_WEB_URL           --value https://football-friends-seven.vercel.app --visibility plaintext
   done
   ```
   On Windows, run this in Git Bash, or run the five commands once per environment by hand.

Never add `SUPABASE_SERVICE_ROLE_KEY` to EAS. Anything inside an app can be extracted.

## Part 4: Firebase project (Android push notifications)

Android delivers push notifications through Firebase, so Expo needs a Firebase project even though the app doesn't use Firebase for anything else.

1. https://console.firebase.google.com → **Create a project** → name it "Football Friends". Google Analytics can stay off.
2. In the project: **Add app → Android**.
   - Android package name: `com.footballfriends.app`
   - *Register app* → **Download `google-services.json`**. Skip the remaining "add the SDK" steps.
3. Put the file in the `football-friends` folder (it is git-ignored, don't commit it) and give it to EAS:
   ```bash
   eas env:create --environment production --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret
   eas env:create --environment preview    --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret
   ```
4. Firebase → ⚙ *Project settings* → **Service accounts** → **Generate new private key**. A second JSON file downloads. Keep it private.
5. Give that key to Expo so its servers can send pushes:
   ```bash
   eas credentials -p android
   ```
   Choose *production* → *Google Service Account* → *Manage your Google Service Account Key for Push Notifications (FCM V1)* → *Set up…* → *Upload a new service account key* and point it at the file from step 4. (The same can be done on expo.dev → your project → *Credentials* → Android.)

## Part 5: Supabase settings

In the Supabase dashboard for project `exqtxouswbcunrgxftzr`:

1. **Authentication → URL Configuration → Redirect URLs → Add URL:** `footballfriends://**`
   Without it, emailed sign-in links and Google sign-in can't return to the phone app.
2. **Authentication → Sign In / Providers → Apple:** enable, and in **Client IDs** enter `com.footballfriends.app`. Leave the secret key empty; the iPhone's built-in sign-in doesn't need it.
3. Finish the open launch items in [RELEASE_STATUS.md](RELEASE_STATUS.md): custom SMTP for emails ([EMAIL_SETUP.md](EMAIL_SETUP.md)), leaked-password protection, a full database backup.

## Part 6: Apple – app record, first build, TestFlight

Do this after Apple has approved the account (Part 1).

1. **Register the bundle ID.** https://developer.apple.com/account → *Certificates, IDs & Profiles* → *Identifiers* → **+** → *App IDs* → *App*.
   - Description: `Football Friends`
   - Bundle ID: *Explicit*, `com.footballfriends.app`
   - Tick **Associated Domains**, **Push Notifications** and **Sign In with Apple** → *Continue* → *Register*.
   - If Apple says the ID is not available, stop and tell me. It then has to change in `app.json`, the link file and Supabase together.
2. **Sign in to App Store Connect:** https://appstoreconnect.apple.com.
3. **Declare your trader status (EU Digital Services Act).** *Business* → *Compliance* → *Digital Services Act*. Apple requires every account to answer this, and an app can't be distributed in the EU without it.
   - A *trader* distributes apps as part of a business or profession. Apple then verifies and publishes your address, phone number and email on the app's page.
   - A free hobby app for friends, with no income, is normally declared as *non-trader*. This is a legal declaration you make yourself, so pick what matches your situation.
4. **Create the app.** *Apps* → **+** → *New App*.
   - Platform: iOS. Name: `Football Friends`. App names are unique across the App Store; if it's taken, use a variant such as `Football Friends: 6-a-side`.
   - Primary language: English (or Romanian). Bundle ID: pick `com.footballfriends.app`. SKU: `footballfriends`. User access: Full.
5. **Build:**
   ```bash
   eas build -p ios --profile production
   ```
   Answer **Yes** when EAS asks to log in to your Apple account, to generate a Distribution Certificate and Provisioning Profile, and to set up Push Notifications. The build takes roughly 15–30 minutes.
6. **Upload to App Store Connect:**
   ```bash
   eas submit -p ios --latest
   ```
   Let EAS create the App Store Connect API key when it offers to.
7. **Install through TestFlight.** After Apple finishes processing the build (10–30 minutes, you get an email): App Store Connect → your app → *TestFlight* → *Internal Testing* → **+** → create a group and add yourself. Install the **TestFlight** app on your iPhone and open the invitation.

## Part 7: Android – first build, Play Console app, internal test

Do this after Google has verified the account (Part 2).

1. **Test build (APK):**
   ```bash
   eas build -p android --profile preview
   ```
   Answer **Yes** to *Generate a new Android Keystore*. When it finishes, open the link (or scan the QR code) on your Android phone and install the APK.
2. **Write down the upload key fingerprint:** `eas credentials -p android` → *production* → *Keystore* → copy the **SHA-256 Fingerprint**. You need it in Part 8.
3. **Store build (AAB):**
   ```bash
   eas build -p android --profile production
   ```
   Download the `.aab` file from the build page on expo.dev.
4. **Create the app in Play Console:** *Home* → **Create app**.
   - App name `Football Friends`, default language, **App** (not game), **Free**, accept the declarations.
5. **First upload, by hand.** Google's API refuses the first upload of a new app, so it can't be done with `eas submit`. *Test and release* → *Testing* → *Internal testing* → **Create new release**.
   - Accept **Play App Signing** when asked (Google manages the final signing key).
   - Upload the `.aab`, give the release a name, *Next* → *Save and publish*.
   - On the *Testers* tab, create an email list with your own address, then open the opt-in link on your phone.
6. **Write down the app signing fingerprint:** *Test and release* → *App integrity* → *Play app signing* → copy the **SHA-256** of the *App signing key certificate*. You need it in Part 8.

## Part 8: Link files and Vercel protection

These make links such as `https://football-friends-seven.vercel.app/join/CODE` open the app, not the browser.

1. In `public/.well-known/apple-app-site-association`, replace `APPLE_TEAM_ID` (it appears twice) with your Team ID from Part 1.
2. In `public/.well-known/assetlinks.json`, replace `PLAY_APP_SIGNING_SHA256` with the fingerprint from Part 7 step 6, and `EAS_UPLOAD_KEY_SHA256` with the one from Part 7 step 2. Keep the `AA:BB:CC:…` format.
3. Commit and push to `main`. Vercel redeploys. (Or send me the three values and I'll make the change.)
4. **Turn off Vercel protection for production:** Vercel → project → *Settings* → *Deployment Protection* → set *Vercel Authentication* to cover only preview deployments (or off). Apple, Google and the store reviewers must reach these files and the privacy policy without logging in. This also opens the web app to the public, so finish the web launch items in RELEASE_STATUS.md first.
5. Check from any computer:
   ```bash
   curl -s https://football-friends-seven.vercel.app/.well-known/assetlinks.json
   curl -s https://football-friends-seven.vercel.app/.well-known/apple-app-site-association
   curl -sI https://football-friends-seven.vercel.app/privacy.html | head -1     # expect 200
   ```
6. Reinstall the app on both phones afterwards. iOS reads the link file when the app is installed or updated.

## Part 9: Test on real phones

Nothing below has been run on a real device yet, so treat this as the first real test of the native apps.

- [ ] Sign up and sign in with email + password
- [ ] Magic link and 6-digit code (open the email on the phone)
- [ ] Continue with Google (both phones)
- [ ] Continue with Apple (iPhone). The first time, onboarding should suggest your name
- [ ] Tap an invite link in WhatsApp or Messages: the app opens on the group
- [ ] Allow notifications. With a second account: fill a match, join the waitlist, cancel a confirmed player → the waitlisted phone gets "You're In!". Also check the teams-picked and chat notifications
- [ ] Join and cancel a match, draw and swap teams, record a result
- [ ] Change the profile photo (the photo-access prompt should mention the profile picture)
- [ ] Delete a throwaway account from Profile

Tell me what fails, with the phone model, and I'll fix it.

## Part 10: Store listings

Prepare once, use in both stores:

- **Name:** Football Friends. **Short description** (max 80 characters on Google): "Organise your weekly 6-a-side football with friends".
- **Full description**, in English and Romanian.
- **Privacy policy URL:** `https://football-friends-seven.vercel.app/privacy.html`
- **Support contact:** an email you read. Apple also wants a **Support URL** (a web page with contact details).
- **A demo account for the reviewers:** an email + password account that is already a member of a group with an upcoming match. Reviewers can't receive magic links, and an empty account shows them nothing. Both stores reject apps they can't get into.
- **Screenshots**, 3–8 of the main screens (matches, match detail, teams, group, chat):
  - iPhone: 1320×2868 or 1290×2796 pixels (6.9" class). Smaller iPhone sizes are generated from these.
  - iPad: 2064×2752 or 2048×2732 pixels. Required because the app currently declares iPad support.
  - Android phone: at least 2 screenshots, 320–3840 pixels per side, 9:16 recommended.
- **Google only:** a 512×512 icon (scale down `assets/icon.png`) and a 1024×500 feature graphic.

**App Store Connect** (your app → *App Store* tab, plus *App Privacy* and *App Information* in the sidebar):

- Category: Sports. Price: Free. Availability: the countries you want.
- **Age rating:** answer the questionnaire truthfully. The app has chat between group members (user-generated content) and no ads, gambling or mature content. The privacy policy says 16+.
- **App Privacy** → *Get Started*: data is collected, all of it for *App Functionality*, linked to the user, **not** used for tracking:
  - Contact Info: Name, Email Address
  - User Content: Photos (profile picture), Other User Content (chat messages, ratings, sign-ups)
  - Identifiers: User ID, Device ID (the push-notification token)
- **App Review Information:** your name, phone and email, and the demo account's email and password.

**Play Console** (*Dashboard* → *Set up your app*, and *Grow users* → *Store presence* → *Main store listing*):

- **App access:** "All or some functionality is restricted" → add the demo account.
- **Ads:** No.
- **Content rating:** fill in the questionnaire (category: social/communication features because of the chat).
- **Target audience:** 16–17 and 18+ (matches the privacy policy).
- **Data safety:** collects Name, Email address, User IDs, Photos, Messages (in-app chat), Device or other IDs. Data is encrypted in transit. Users can request deletion. No data is shared with third parties for their own use.
- **Account deletion:** URL `https://football-friends-seven.vercel.app/privacy.html` (section 7 explains in-app deletion).
- Financial features, health, news, government: none. Advertising ID: not used.
- Check these answers against the privacy policy before submitting; you are the one declaring them.

## Part 11: Submit the iPhone app for review

1. App Store Connect → your app → *App Store* tab → the `1.0` version.
2. Add the screenshots, description, keywords, support URL and privacy policy URL.
3. Under *Build*, pick the build you uploaded in Part 6.
4. **Add for Review** → **Submit**. Review usually takes one to three days. If Apple rejects it, they say why in *App Review*; send me the message.
5. After approval, release it (automatic or manual, your choice on the version page).

## Part 12: Android – closed test, then production

Google requires this of personal accounts created after November 2023.

1. Play Console → *Test and release* → *Testing* → **Closed testing** → *Manage track* → **Create new release** → add the same build from the internal track (*Add from library*).
2. *Testers* tab: add an email list with **at least 12** Google accounts. Set the countries.
3. Send the release for review. Closed tests are reviewed before testers can install.
4. Send the opt-in link to your testers. Each one opens it, accepts, and installs from Google Play.
5. **All 12 must stay opted in for 14 days in a row.** If someone leaves and the count drops below 12, the clock is at risk; add a few extra testers as a margin.
6. After 14 days: *Dashboard* → **Apply for production access**. Answer the questions about how you tested. Google's review usually takes up to seven days.
7. When access is granted: *Production* → *Create new release* → add the build → choose countries → *Send for review* → roll out.

Later Android releases can be uploaded with `eas submit -p android --latest` once a Google Play service account is set up: https://docs.expo.dev/submit/android/.

## What I can still do in the code

Tell me which of these you want:

1. **Fill in the link files** (Part 8) once you send me the Team ID and the two SHA-256 fingerprints.
2. **Chat reporting and blocking.** The match chat has no way to report a message or block a person. Apple (guideline 1.2) and Google both require that of apps with user-generated content, and reviewers often reject for it. I recommend adding it before Part 11.
3. **A support page** (`/support.html`) for Apple's Support URL field.
4. **Store screenshots** generated from the web app at the exact pixel sizes.
5. **Turn off iPad support**, if you'd rather not provide iPad screenshots. The app would still run on iPads in iPhone size.

## After launch

- Each update: `eas build -p all --profile production`, then `eas submit -p ios --latest` and upload (or `eas submit`) for Android. Build numbers increase automatically.
- Keep the Apple membership paid and the Google contact details verified.
- Update the Expo SDK roughly twice a year; the stores require recent build tools.
- Push delivery problems: Supabase → Edge Functions → Logs, and https://expo.dev/notifications.

## Sources checked (November 2026)

- Google: [testing requirements for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465), [information required to create an account](https://support.google.com/googleplay/android-developer/answer/13628312)
- Apple: [enrolment](https://developer.apple.com/programs/enroll/), [EU Digital Services Act compliance](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-compliance-information)
- Expo: [submitting to Google Play](https://docs.expo.dev/submit/android/)

Screenshot sizes and review times come from secondary guides; the consoles show the current values when you upload.
