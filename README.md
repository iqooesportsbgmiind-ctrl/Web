# iQOO Esports Event Web

React + Vite frontend and Hono API on one Cloudflare Worker. Static assets are served by the same Worker; no database or persistent user profile store is configured.

## Current implementation

- Responsive event arena UI with loading screen and Lucky Spin presentation.
- Hono API routes: `GET /api/health`, `GET /api/event`, `POST /api/spin`, `GET /api/auth/start`, and protected `POST /api/email/test`.
- Gmail SMTP sender runs only in the Worker using Cloudflare TCP sockets with STARTTLS on port 587.
- Email test route sends a fixed test notice only to the configured `MAIL` recipient. It does not accept arbitrary recipients or message bodies.
- Email test route requires the additional `EMAIL_TEST_TOKEN` secret in an Authorization Bearer header.
- API fails closed: spin and login do not pretend to work without BGMI's official integration contract.
- No user-submitted details, BGMI passwords, OTPs, spin history, or personal profiles are stored.
- No email address or credentials are committed to source control.

## Required Cloudflare variables and secrets

Set these in Worker > Settings > Variables and Secrets:

| Name | Type | Purpose |
| --- | --- | --- |
| `MAIL` | Secret or variable | BGMI's receiving email address |
| `GMAIL_USER` | Secret | Gmail sender account |
| `GMAIL_APP_PASSWORD` | Secret | Gmail App Password |
| `EMAIL_TEST_TOKEN` | Secret | Random private token protecting the email test route |

Use **Secret** for `GMAIL_USER`, `GMAIL_APP_PASSWORD`, and `EMAIL_TEST_TOKEN`. `MAIL` can also be a Secret to keep the recipient address out of public configuration. Never put these values in GitHub, frontend variables, source files, or chat.

The `MAIL` value must be a complete email address such as `team@example.com`. The Worker validates it before sending.

## Test email delivery

Create a long random `EMAIL_TEST_TOKEN` locally and add it as a Cloudflare Worker Secret. Do not share it with anyone or put it in GitHub.

After deploying, call the protected endpoint from a trusted terminal:

```bash
curl -X POST "https://YOUR-WORKER-URL/api/email/test" \
  -H "Authorization: Bearer YOUR_EMAIL_TEST_TOKEN"
```

The endpoint always sends a fixed test message to `MAIL`; the browser cannot choose the recipient or content. A successful response means Gmail accepted the SMTP submission, not that a human recipient has read the message. Check the recipient inbox and spam folder.

## Run locally

Requirements: Node.js 20.19+.

```bash
npm install
npm run dev
```

For the Worker locally, put local-only values in `.dev.vars` (never commit that file):

```ini
MAIL=team@example.com
GMAIL_USER=sender@gmail.com
GMAIL_APP_PASSWORD=your-app-password
EMAIL_TEST_TOKEN=your-long-random-test-token
```

Then run:

```bash
npm run build
npm run cf:dev
```

## Deploy

```bash
npm install
npm run cf:deploy
```

## Required before a real event launch

1. BGMI's approved OAuth/authentication contract: issuer/authorization URL, client identifier, redirect URI rules, scopes, PKCE requirements, token exchange and callback validation.
2. BGMI's approved reward API contract: eligibility, server-side spin/award semantics, idempotency key, rate limits, response schema and reconciliation.
3. BGMI's approved event notification rules: which verified event transitions should trigger email, permitted message content, and retention requirements.
4. Authorized brand artwork, wheel artwork, background music and tap sound files in the Assets repository, plus exact approved usage guidelines.
5. Confirm the Instagram campaign access policy. Browser/referrer detection alone cannot prove a visitor came from Instagram.

## Important

This repository is a secure implementation foundation and test UI, not a claim that BGMI authentication, real reward issuance, player selection, or email-triggering on successful login is already connected. The Gmail SMTP test endpoint verifies the configured sender and recipient only. Do not set `EVENT_ENABLED=true` until official authentication, rewards, and campaign approval have been implemented and tested end-to-end.
