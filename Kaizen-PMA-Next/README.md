# Kaizen PMA · Next.js frontend setup

This update replaces the vanilla HTML, CSS, and JavaScript public website and staff access screens with a Next.js App Router project using React and TypeScript. The Node gateway exposes the same-origin REST API and the OpenAPI contract. Your Java 25 Spring Boot modular monolith, PostgreSQL 17 database, and Flyway migration history stay in your existing STS project.

The landing page uses a white, navy, and muted-gold theme, a Doha skyline, and a Continue button that scrolls to the platform section. The supplied Vercel link was unavailable during implementation, so the release uses that design brief as its reference.

## 1. Extract the complete source

1. Install Node.js 22 or newer and VS Code. Keep your existing STS, Java 25, and PostgreSQL 17 installations.
2. Download `Kaizen_PMA_Next_Source.mjs` to the folder that contains your existing project folder. Open PowerShell in the download location.
3. Run the commands below. The extractor only creates a new destination. It stops if that destination already exists.

```powershell
node --version
node .\Kaizen_PMA_Next_Source.mjs
cd .\Kaizen-PMA-Next
```

To choose another destination, pass a path whose parent already exists.

```powershell
node .\Kaizen_PMA_Next_Source.mjs "C:\Projects\Kaizen-Next-Review"
```

| Folder or file | What it contains |
| --- | --- |
| `frontend/app/(public)/` | Public App Router pages for the landing page, property explorer, sign in, sign up, forgot password, and property onboarding |
| `frontend/app/staff/` | Staff access-key screen and the private welcome, sign-in, sign-up, and application health screens |
| `frontend/app/globals.css` | Responsive layout, typography, colors, and shared component styles |
| `frontend/components/` | React components for navigation, auth, OTP verification, Firebase, property listing, and staff |
| `frontend/lib/` | Same-origin REST client with CSRF, password validation, and server-side staff view protection |
| `frontend/public/` | Local landing-page image |
| `gateway/server.mjs` | Local public and private gateway listeners and Spring/Next.js routing |
| `docs/api/openapi.json` | REST request and response contract |

## 2. Start PostgreSQL and Spring Boot

1. Start your PostgreSQL 17 service. Use the existing Kaizen development database and its credentials.
2. In STS, open **Run → Run Configurations → Spring Boot App → kaizen-api**. Keep the `local` profile active and add or retain these settings in the **Environment** tab.

| Name | Local value |
| --- | --- |
| `KAIZEN_DB_URL` | Your JDBC URL, for example `jdbc:postgresql://127.0.0.1:5432/kaizen_pma` |
| `KAIZEN_DB_USER` | Your Kaizen database user, for example `kaizen_app` |
| `KAIZEN_DB_PASSWORD` | That database user's password |
| `SERVER_ADDRESS` | `127.0.0.1` |
| `SERVER_PORT` | `8080` |
| `KAIZEN_AUTH_DISPLAY_LOCAL_OTP` | `true` if your local controller uses `kaizen.auth.display-local-otp` |
| `KAIZEN_STAFF_GATE_KEY` | The existing 64-character lowercase hexadecimal staff access key, shared with the two Node processes |
| `KAIZEN_STAFF_INVITE_EMAIL` | The email allowed to register as a Kaizen staff member, when configured by your existing backend |
| `KAIZEN_STAFF_INVITE_CODE` | Your backend staff invitation code, used once to create the staff account |

3. Run Spring Boot. Check the console for a successful Flyway validation/migration and a started server on port 8080. This delivery includes no new database migration. Keep applied Flyway files intact.
4. Check the backend in STS for the latest public signup, OTP, password reset, Firebase, and staff gateway code. The frontend calls those existing REST endpoints. For example, password reset requires `POST /api/v1/auth/public/password/reset` and social auth requires `POST /api/v1/auth/public/social`. Verify the current Spring controller against `docs/api/openapi.json` if you have an older copy of the project. The staff Spring filter must validate the `X-Kaizen-Staff-Gateway` header using the key shared with the gateway.

The access key unlocks the private staff screen. The invitation creates a staff account. Staff then sign in using the email and password used to create that account.

## 3. Configure Firebase for Google and Apple

In a PowerShell window opened at the extracted project root, run the following.

```powershell
cd .\frontend
npm ci
Copy-Item .env.local.example .env.local
code .
```

1. In Firebase Console, open **Project settings → General → Your apps → Web app**. Fill the four `NEXT_PUBLIC_FIREBASE_*` values in `frontend/.env.local` with `apiKey`, `authDomain`, `projectId`, and `appId` from the same Firebase project. Your screenshot showed the project `kaizen-69fcd` and auth domain `kaizen-69fcd.firebaseapp.com`, so use those values if you are still using that project.
2. In **Authentication**, enable Google and Apple as sign-in providers. Add `localhost` under **Settings → Authorized domains**. Finish Apple's Services ID and callback setup in the Apple Developer portal and Firebase, including the Firebase callback URL shown in the Apple provider setup. See [Firebase Google setup](https://firebase.google.com/docs/auth/web/google-signin) and [Firebase Apple setup](https://firebase.google.com/docs/auth/web/apple).
3. Confirm Spring's existing Firebase Admin verifier uses this same project. Keep its service account on the backend. Both buttons exchange a Firebase ID token for a Kaizen session through the same REST route. Rebuild Next.js after changing the public Firebase variables. Email/password flows also work without Firebase configured.

## 4. Start Next.js and the gateway

Stop your old Node gateway if it is already using port 3000. Start the two processes in separate PowerShell windows so the gateway and Next.js both receive the same staff key as STS.

**Terminal A** · Open in the extracted project root.

```powershell
cd .\frontend
$env:KAIZEN_STAFF_GATE_KEY = Read-Host 'Enter your existing local staff access key'
npm run typecheck
npm run build
npm start
```

**Terminal B** · Open in the extracted project root.

```powershell
$env:KAIZEN_STAFF_GATE_KEY = Read-Host 'Enter your existing local staff access key'
node .\gateway\server.mjs
```

You can leave the key empty to run only the public gateway. For iterative editing you can run `npm run dev` in Terminal A and refresh the browser through the public or staff gateway after source changes.

| Purpose | URL |
| --- | --- |
| Public website | <http://localhost:3000/> |
| Platform section | <http://localhost:3000/#platform> |
| Property explorer | <http://localhost:3000/properties> |
| OpenAPI JSON | <http://localhost:3000/openapi.json> |
| Staff key entry | <http://127.0.0.1:3001/staff/access> |
| Internal Next.js service | `127.0.0.1:3100` |
| Internal Spring Boot service | `127.0.0.1:8080` |

Use the browser-facing gateway addresses. The different hostnames keep the public and staff session cookies separate on the local machine.

## 5. Verify the flows

1. Open the home page and click **Continue to platform**. The address ends in `/#platform` and the browser scrolls to the feature cards. Try the navigation at desktop and mobile widths.
2. Go to **Sign up**. Generate the development OTPs for phone and email. Confirm each code appears on screen, each resend waits 30 seconds, and each timer and Resend button disappears after successful verification. Finish using matching passwords with at least 12 characters, uppercase and lowercase letters, a number, and punctuation. A successful signup goes to **Properties**.
3. On the sign-in page, use an existing account or **Forgot password?**. Verify the phone code and set a matching new password. Check **Sign in with Google** and **Sign in with Apple** after both providers are configured.
4. In a signed-out session, select **Add & Manage Property** and then a listing role. The sign-in dialog appears and keeps your selected role. Sign in and test Owner publishing through Spring. The Agent, Property Developer, and Maintenance Provider screens provide onboarding entries. Their business workflows still require their corresponding backend modules.
5. Visit `http://localhost:3000/staff`. Expect 404. Open the separate staff access URL, enter the key, and confirm **Welcome to Kaizen** with separate staff sign-in and signup choices. After staff sign-in, click **Check application health**.
6. Open the browser's Network tab. Your website calls `/api/v1/...` on the current gateway. Inspect `/openapi.json` or import it into your API client to see the paths and schemas. Google and Apple provider popups use Firebase, with the resulting credential exchanged for a session through the gateway.

## Troubleshooting

| Result | Check |
| --- | --- |
| `EADDRINUSE` | Stop the instance already using 3000, 3001, or 3100 and restart the gateway or Next.js. |
| `502` from the gateway | Start Next.js on 3100 for page requests or Spring on 8080 for REST requests. |
| `404` after entering the staff key | Confirm the staff URL uses `127.0.0.1:3001` and the same lowercase, 64-character hex key is set in both processes. |
| REST `404` for reset or social auth | Compare the current STS mappings with the OpenAPI file. An older controller may lack that handler. |
| OTP request succeeds but no local code appears | Check the Spring local profile, its OTP display setting, and the response's `localCode` field. |
| `auth/configuration-not-found` or `auth/unauthorized-domain` | Check the Firebase project, Authentication setup, authorized `localhost` domain, and the values compiled into the frontend. |

This gateway binds to loopback HTTP for local testing. Use HTTPS and your private staff access controls before deploying. Keep development OTP display disabled on any shared deployment.

## Image credit

[Doha Corniche skyline](https://commons.wikimedia.org/wiki/File:Corniche_Doha_Qatar.jpg) by StellarD, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The included copy was converted to WebP.
