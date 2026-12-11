# iQOO Esports × BGMI Event Website

React + TypeScript + Vite frontend with a Hono API on Cloudflare Workers. Static assets are served by the same Worker. No database, KV, or persistent player-profile store is configured.

## User flow

1. Event landing page and animated loading screen.
2. Lucky Spin showcase.
3. Player details form.
4. Verification-pending confirmation after the email service accepts the submission.

## Current implementation boundaries

- Google, Facebook, and X are account-option selectors only. They are not live OAuth sign-in and must never collect social passwords or OTPs. BGMI must provide the approved authentication contract before real sign-in can be enabled.
- The only visible `TESTING` label is beside the BGMI Player ID input. Player ID accepts ordinary text keyboard input (letters, numbers, underscore, hyphen).
- The form collects BGMI Player ID and in-game name, with consent. It does not ask for Google/Facebook/X credentials.
- `POST /api/registration` validates input on the Worker and sends those details directly to the configured `MAIL` recipient through Gmail SMTP. It does not write player profiles to a database, KV, browser storage, or Worker storage.
- The confirmation screen is verification-pending; it does not claim an item was granted.
- Lucky Spin is a front-end showcase interaction only. It does not award an in-game item or establish official prize odds.
- Background audio uses `Assets/audio/Always.mp3` and loops. Browsers can block audible autoplay until the visitor interacts with the page; the app retries on first interaction.
- The top-centre overlay is served from `Assets/Overlays/top_centre.webp`. Current BGMI wordmark and hero backdrop still use third-party hosted artwork; replace them with BGMI/iQOO-approved WebP files from the partner asset pack before production approval.
- API routes: `GET /api/health`, `GET /api/event`, `POST /api/registration`, protected `POST /api/email/test`, `POST /api/spin`, and `GET /api/auth/start`.

## Cloudflare Worker variables and secrets

Set these on the exact Worker named `iqoobgmievent` under **Settings → Variables and Secrets**:

| Name | Type | Purpose |
| --- | --- | --- |
| `MAIL` | Secret | Complete BGMI recipient email address |
| `GMAIL_USER` | Secret | Gmail sender account |
| `GMAIL_APP_PASSWORD` | Secret | Gmail App Password |
| `EMAIL_TEST_TOKEN` | Secret | Optional private token for the email test endpoint |

Keep values in Cloudflare only. Never commit them or share them in chat. `MAIL` must be a complete email address containing `@`; a domain-only value is rejected. The current connected Worker inspection did not show these three required email bindings, so email submission is not ready until they are present on this exact Worker.

## Email behavior

The registration endpoint sends only the BGMI Player ID, in-game name, selected account option, timestamp, and reference to the fixed `MAIL` recipient. The browser cannot choose the recipient or email content. Same-origin validation, input validation, and consent are required.

The private email test endpoint sends a fixed message to `MAIL` and requires `EMAIL_TEST_TOKEN` as a Bearer token. It never accepts a caller-supplied recipient or message.

## Build and deploy

```sh
npm install
npm run build
npm run cf:deploy
```

GitHub Actions deploys on pushes to `main` using `.github/workflows/deploy.yml`. The latest build/typecheck completed successfully, but the deploy step failed with Cloudflare error `9109 Invalid access token`. Update the GitHub repository secret `CLOUDFLARE_API_TOKEN` with a valid Cloudflare token that can edit Workers scripts for this account. The account ID is currently configured in the workflow. Do not place the token in source code.

The Worker `workers.dev` subdomain is enabled at:

`https://iqoobgmievent.iqooesports-bgmiind.workers.dev`

## Required before genuine production use

1. BGMI-approved OAuth/login integration and registered provider credentials.
2. BGMI-approved reward catalogue, official spin rules/odds, eligibility and award confirmation.
3. BGMI-approved artwork, loading animation, background music and tap sounds.
4. Confirmed recipient email address and the exact user fields BGMI expects.
5. Any official Instagram campaign access controls. Referrer checks alone cannot prove a visitor came from Instagram.

Do not activate real rewards or describe provider selectors as successful social login until BGMI supplies the relevant official integration contract.
