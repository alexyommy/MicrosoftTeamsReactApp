# Teams + Dataverse React POC

A proof-of-concept React app that runs as a **Microsoft Teams personal tab** and
reads/writes **Microsoft Dataverse** data (the `account` table).

It follows the architecture from the "React app in Teams" walkthrough, updated
to the current stack:

| Video (older) | This POC (current) |
|---|---|
| `microsoftTeams.initialize()` (teams-js v1) | `app.initialize()` (**teams-js v2**) |
| App Studio | **Teams Developer Portal** / manifest v1.17 zip |
| "Query Dataverse via Microsoft Graph" | **Dataverse Web API** (`/api/data/v9.2/`) — Graph does not expose Dataverse tables |
| ngrok for local HTTPS | ngrok or **VS Code dev tunnels** |

## What's inside

```
src/
  hooks/useTeams.ts          Initializes the Teams JS SDK, exposes context + theme
  auth/getToken.ts           Teams SSO token acquisition (+ notes on OBO exchange)
  services/dataverse.ts      Swappable Dataverse client: mock or real Web API
  components/                Teams context card, Accounts table + create form
appPackage/
  manifest.json              Teams app manifest (personal tab)
scripts/
  generate-icons.mjs         Generates the required color/outline PNG icons
  package-teams-app.mjs      Zips manifest + icons for upload to Teams
```

The app runs in three modes, so you can see it working before doing any Azure
setup:

1. **Browser dev mode + mock data** — `npm run dev`, zero configuration.
2. **Inside Teams + mock data** — proves the Teams integration (context, theme,
   iframe) without touching Dataverse.
3. **Inside Teams + real Dataverse** — via the Dataverse Web API with a bearer
   token.

## 1. Run it locally (no setup)

```bash
npm install
npm run dev
```

Open http://localhost:53000. You'll see the "Browser dev mode" badge, the
(empty) Teams context card, and a working accounts list backed by mock data.

## 2. Load it into Teams

Teams tabs must be served from **HTTPS**, so tunnel your dev server:

```bash
# with ngrok
ngrok http 53000
# or with VS Code / CLI dev tunnels
devtunnel host -p 53000 --allow-anonymous
```

Then:

1. Replace every `YOUR-TUNNEL-DOMAIN` in `appPackage/manifest.json` with your
   tunnel domain (e.g. `abc123.ngrok-free.app` — domain only, no `https://`,
   in `validDomains`).
2. Build the app package: `npm run package:teams` → creates
   `appPackage/build/teams-app.zip`.
3. In Teams: **Apps → Manage your apps → Upload an app → Upload a custom app**
   and pick the zip. (Custom app uploading must be allowed by your tenant
   admin; alternatively import the zip in the
   [Teams Developer Portal](https://dev.teams.microsoft.com) and use
   "Preview in Teams".)
4. Open the app — the badge flips to "Running inside Teams" and the context
   card fills in with your user, tenant, and theme. Switch the Teams theme to
   see the tab follow it live.

## 3. Connect to a real Dataverse environment

### Quick path (POC, no server required)

1. Copy `.env.example` to `.env.local`, set:
   ```
   VITE_USE_MOCK_DATAVERSE=false
   VITE_DATAVERSE_URL=https://yourorg.crm.dynamics.com
   ```
2. Restart `npm run dev`. The Accounts card now shows a token field.
3. Get a user token for your environment with the Azure CLI:
   ```bash
   az login
   az account get-access-token --resource https://yourorg.crm.dynamics.com \
     --query accessToken -o tsv
   ```
4. Paste the token into the field — the table now reads and creates real
   `account` rows through the Dataverse Web API
   (`GET/POST {org}/api/data/v9.2/accounts`).

> Tokens expire after ~1 hour; paste a fresh one when calls start failing
> with 401.

### Production path (SSO)

The token Teams SSO gives your tab (`authentication.getAuthToken()`) is scoped
to *your app registration*, not to Dataverse. A browser app inside the Teams
iframe can't silently upgrade it, so the production pattern is:

1. **Entra ID app registration**
   - Expose an API: Application ID URI `api://YOUR-TUNNEL-DOMAIN/{clientId}`,
     add scope `access_as_user`, pre-authorize the Teams client IDs
     `1fec8e78-bce4-4aaf-ab1b-5451cc387264` (desktop/mobile) and
     `5e3ce6c0-2b1f-4285-8d4b-75ee78787346` (web).
   - Add delegated permission **Dynamics CRM → user_impersonation**.
2. **Manifest**: add to `appPackage/manifest.json`:
   ```json
   "webApplicationInfo": {
     "id": "<clientId>",
     "resource": "api://YOUR-TUNNEL-DOMAIN/<clientId>"
   }
   ```
3. **Small token-exchange API** (Azure Function or any backend): accept the
   SSO token, validate it, and use the **On-Behalf-Of flow** to exchange it
   for a token with scope `https://yourorg.crm.dynamics.com/.default`; return
   it to the tab. Wire that call into `getToken` in `src/App.tsx` in place of
   the pasted token.
4. Ensure each user has a Dataverse security role in the target environment
   (Web API calls run as the user).

## Useful references

- Teams JS SDK v2: https://learn.microsoft.com/microsoftteams/platform/tabs/how-to/using-teams-client-library
- Teams tab SSO: https://learn.microsoft.com/microsoftteams/platform/tabs/how-to/authentication/tab-sso-overview
- Dataverse Web API: https://learn.microsoft.com/power-apps/developer/data-platform/webapi/overview
- App manifest schema: https://learn.microsoft.com/microsoftteams/platform/resources/schema/manifest-schema
