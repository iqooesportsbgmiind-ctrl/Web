# iQOO Esports Event Web

React + Vite frontend and Hono API on one Cloudflare Worker. Static files are served by the same Worker. No database, KV, or persistent player-profile store is configured.

## Current event preview

- Responsive event landing page with animated loading screen and an interactive reward-wheel preview.
- Two-stage user journey: Lucky Spin preview, then player verification details.
- Google, Facebook, and Twitter are visual provider-selection placeholders marked TESTING. They are not live OAuth sign-in and never request social passwords or OTPs.
- Player form accepts only BGMI Player ID and in-game name. Both are explicitly marked as testing inputs.
- POST /api/registration validates the form on the Worker and emails the submitted player ID, in-game name, selected preview provider, timestamp, and reference directly to MAIL.
- Submitted player details are not written to a database, KV, logs, browser storage, or a Worker data store. The email provider will retain the email according to its own policies.
- The confirmation page says details were submitted for review; it does not claim an in-game reward was granted.
- Background music loops from `Assets/audio/Always.mp3`. Browsers may block autoplay until the visitor taps the sound control. A separate official tap-effect file was not found in the Assets repository.
- The top-centre overlay is served from the Assets repository at `Overlays/top_centre.webp`. The BGMI-style hero backdrop is currently a temporary third-party BGMI Lucky Spin screenshot; replace it with partner-approved WebP artwork in Assets before final approval. The wordmark is still referenced from Wikimedia Commons.
- API routes: GET /api/health, GET /api/event, POST /api/registration, protected POST /api/email/test, POST /api/spin, and GET /api/auth/start.

## Cloudflare variables and secrets

Set these in Worker > Settings > Variables and Secrets:

| Name | Type | Purpose |
| --- | --- | --- |
| MAIL | Secret | BGMI/event-team recipient address |
| GMAIL_USER | Secret | Gmail sender account |
| GMAIL_APP_PASSWORD | Secret | Gmail App Password |
| EMAIL_TEST_TOKEN | Secret | Private token for the fixed email test endpoint |

Keep all four values in Cloudflare only. Never put them in GitHub source, frontend environment variables, or chat.

Important: MAIL must be a complete email address (for example, team@example.com), not only a domain name. The Worker rejects invalid recipient values.

## Email behavior

The registration endpoint sends a plain-text email directly to the configured MAIL recipient. It does not accept a recipient or email body from the browser. It does not write player details or client IP addresses to a database, KV, or in-memory rate-limit map. It requires same-origin requests, valid input, and explicit consent. Email delivery requires MAIL to be a complete email address; a domain-only string is rejected.

The private email test endpoint always sends a fixed test message to MAIL. It requires EMAIL_TEST_TOKEN as a Bearer token and does not allow callers to choose the recipient or message content.

Test the email endpoint from a trusted terminal:

    curl -X POST "https://YOUR-WORKER-URL/api/email/test" \
      -H "Authorization: Bearer YOUR_EMAIL_TEST_TOKEN"

A successful response means Gmail accepted the SMTP submission, not that the recipient read the message. Check the recipient inbox and spam folder.

## Local development

Requirements: Node.js 20.19+.

    npm install
    npm run dev

For local Worker development, use a local-only .dev.vars file (never commit it):

    MAIL=team@example.com
    GMAIL_USER=sender@gmail.com
    GMAIL_APP_PASSWORD=your-app-password
    EMAIL_TEST_TOKEN=your-long-random-test-token

Then run:

    npm run build
    npm run cf:dev

## Deploy

    npm run cf:deploy

## Not yet production-integrated

1. BGMI-approved OAuth contract and registered social/identity provider setup.
2. BGMI-approved reward/eligibility API and server-side award confirmation.
3. Official reward catalog, final wheel probabilities, and approved event rules.
4. Official partner-approved WebP art, BGMI background music, and tap sounds.
5. Final confirmation of the exact recipient address and data fields BGMI expects.
6. Instagram campaign access requirements. Referrer checks alone cannot securely prove a visitor came from Instagram.

Do not enable real reward issuance or represent the provider buttons as real login until BGMI supplies the approved integration contract. This repository is a working event-flow preview with direct email submission of non-password player details, not a live BGMI account authentication or item-award system.


## Automatic Cloudflare deployment from GitHub

The repository now includes `.github/workflows/deploy.yml`. It builds the React/Vite app and deploys the Worker plus the `dist/` static assets whenever `main` is updated.

Before the workflow can deploy, add these GitHub repository settings:

- **Settings → Secrets and variables → Actions → Secrets**: add `CLOUDFLARE_API_TOKEN` with a Cloudflare API token that has permission to edit Workers scripts for the target account.
- **Settings → Secrets and variables → Actions → Variables**: add `CLOUDFLARE_ACCOUNT_ID` with the Cloudflare account ID.

Do not put the API token in source code, commit history, workflow YAML, or chat. Once those two GitHub settings are present, push to `main` or manually run the workflow from the Actions tab.

The currently deployed Cloudflare script was inspected on 2026-12-12 and still contained a minimal `Hello world` handler with no static-assets or environment bindings. The repository source is ahead of that deployed script. The workers.dev subdomain is already enabled. This workflow is the intended route to build and deploy the repository's configured Wrangler application; it has not been run yet because the GitHub Actions Cloudflare token is not configured here.
