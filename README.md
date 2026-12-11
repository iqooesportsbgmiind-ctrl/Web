# iQOO Esports Event Web

React + Vite frontend and Hono API on one Cloudflare Worker. Static assets are served by the same Worker; no database or persistent user profile store is configured.

## Current implementation

- Single-page event arena with loading screen, responsive lucky-wheel presentation and player verification entry point.
- Hono API routes: `GET /api/health`, `GET /api/event`, `POST /api/spin`, `GET /api/auth/start`.
- API fails closed: spin and login do not pretend to work without the BGMI-approved integration contract.
- No user-submitted details, passwords, OTPs, spin history, or personal profiles are stored.
- No email address or credentials are committed to source control.
- Cloudflare observability is enabled in Wrangler config.

## Run locally

Requirements: Node.js 20.19+.

```bash
npm install
npm run dev
```

For the Worker locally:

```bash
npm run build
npm run cf:dev
```

## Deploy

```bash
npm install
npm run cf:deploy
```

Set the Cloudflare account and deployment target in your own Wrangler environment. Do not add secrets to GitHub.

## Required before a real event launch

1. BGMI's approved OAuth/authentication contract: issuer/authorization URL, client identifier, redirect URI rules, scopes, PKCE requirements, token exchange and callback validation.
2. BGMI's approved reward API contract: eligibility, server-side spin/award semantics, idempotency key, rate limits, response schema and reconciliation.
3. BGMI's approved email-delivery contract and retention rules. A mail address alone is not enough to safely implement sending.
4. Authorized brand artwork, wheel artwork, background music and tap sound files in the Assets repository, plus the exact approved usage guidelines.
5. Confirm the Instagram campaign access policy. Browser/referrer detection alone cannot prove a visitor came from Instagram.

Keep all private values in Cloudflare Worker secrets. Never put them in `VITE_*` variables, React code, GitHub, or browser storage.

## Assets repository convention

Use stable, lowercase filenames, for example `a.webp`, `b.webp`, `c.webp`, `d.webp`. Audio files should use their original supported audio formats, not be renamed to WebP. Update the approved asset manifest and UI references only after files are uploaded and verified.

## Important

This repository is a secure implementation foundation and UI build, not a claim that BGMI authentication, real reward issuance, or email delivery is already connected. Do not set `EVENT_ENABLED=true` until the official integrations and campaign approval have been implemented and tested end-to-end.
