import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { sendGmailNotice } from "./mailer";

interface Env {
  EVENT_ENABLED?: string;
  EVENT_NAME?: string;
  MAIL?: string;
  GMAIL_USER?: string;
  GMAIL_APP_PASSWORD?: string;
  EMAIL_TEST_TOKEN?: string;
  ASSET_BASE_URL?: string;
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

const app = new Hono<{ Bindings: Env }>();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uidPattern = /^[A-Za-z0-9_-]{5,32}$/;
const allowedProviders = new Set(["Facebook", "Twitter"]);
const allowedCollabGames = new Set(["A", "B", "C", "UNKNOWN"]);

function jsonNoStore(c: any, body: unknown, status = 200) {
  c.header("Cache-Control", "no-store, max-age=0");
  c.header("Pragma", "no-cache");
  return c.json(body, status);
}

function cleanField(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

app.use("*", secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    fontSrc: ["'self'", "data:"],
    imgSrc: ["'self'", "data:", "https://raw.githubusercontent.com", "https://upload.wikimedia.org", "https://staticg.sportskeeda.com", "https://static.wixstatic.com"],
    mediaSrc: ["'self'", "https://raw.githubusercontent.com"],
    connectSrc: ["'self'"],
    frameAncestors: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"]
  },
  strictTransportSecurity: "max-age=31536000; includeSubDomains; preload"
}));

// Make downstream response headers mutable before secureHeaders runs.
app.use("*", async (c, next) => {
  await next();
  const response = c.res;
  c.res = new Response(response.body, response);
});

app.get("/api/health", (c) => jsonNoStore(c, {
  ok: true,
  service: "iqoobgmievent",
  timestamp: new Date().toISOString()
}));

app.get("/api/event", (c) => {
  const mailReady = Boolean(
    c.env.MAIL &&
    c.env.GMAIL_USER &&
    c.env.GMAIL_APP_PASSWORD &&
    emailPattern.test(c.env.MAIL)
  );
  return jsonNoStore(c, {
    name: c.env.EVENT_NAME || "iQOO ESPORTS EVENT",
    enabled: c.env.EVENT_ENABLED === "true",
    integrations: {
      authentication: "preview-only-no-social-oauth",
      rewards: "preview-only-no-game-award",
      emailDelivery: mailReady ? "configured" : "not-configured"
    }
  });
});

// Player details are sent directly to the configured event mailbox and are not persisted.
app.post("/api/registration", async (c) => {
  const origin = c.req.header("Origin");
  const requestUrl = new URL(c.req.url);
  if (!origin || origin !== requestUrl.origin) {
    return jsonNoStore(c, { ok: false, code: "ORIGIN_NOT_ALLOWED", message: "Please submit this form from the event website." }, 403);
  }

  if (!c.env.MAIL || !emailPattern.test(c.env.MAIL) || !c.env.GMAIL_USER || !c.env.GMAIL_APP_PASSWORD) {
    return jsonNoStore(c, { ok: false, code: "EMAIL_CONFIGURATION_INCOMPLETE", message: "The event submission service is not configured yet." }, 503);
  }

  const contentType = c.req.header("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonNoStore(c, { ok: false, code: "JSON_REQUIRED" }, 415);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return jsonNoStore(c, { ok: false, code: "INVALID_JSON" }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonNoStore(c, { ok: false, code: "INVALID_INPUT" }, 400);
  }

  const input = body as Record<string, unknown>;
  // Honeypot: quietly reject automated form submissions.
  if (typeof input.website === "string" && input.website.trim()) {
    return jsonNoStore(c, { ok: true, reference: "RECEIVED" });
  }

  const provider = typeof input.provider === "string" ? input.provider : "";
  const playerId = typeof input.playerId === "string" ? input.playerId.trim() : "";
  const playerName = typeof input.playerName === "string" ? input.playerName.trim() : "";
  const consent = input.consent === true;

  if (!allowedProviders.has(provider) || !uidPattern.test(playerId) || playerName.length < 2 || playerName.length > 24 || /[\r\n<>]/.test(playerName) || !consent) {
    return jsonNoStore(c, { ok: false, code: "VALIDATION_FAILED", message: "Check the player ID, in-game name and consent, then try again." }, 400);
  }

  const reference = crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
  const submittedAt = new Date().toISOString();

  try {
    await sendGmailNotice({
      username: c.env.GMAIL_USER,
      appPassword: c.env.GMAIL_APP_PASSWORD,
      recipient: c.env.MAIL,
      subject: "iQOO BGMI Event - Player Details " + reference,
      text: [
        "PLAYER DETAILS SUBMISSION",
        "",
        "Reference: " + reference,
        "Submitted at: " + submittedAt,
        "Selected account option: " + provider,
        "BGMI Player ID: " + playerId,
        "In-game name: " + playerName,
        "",
        "The selected provider is a visual testing option only. No social account credentials were collected.",
        "These details were submitted by the player for event-team eligibility review.",
        "No player profile was stored by this Worker."
      ].join("\n")
    });
    return jsonNoStore(c, {
      ok: true,
      reference,
      message: "Your player details were submitted to the configured event email for review."
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "EMAIL_SEND_FAILED";
    console.error(JSON.stringify({ level: "error", code, route: "/api/registration" }));
    const publicMessage = code === "MAIL_RECIPIENT_INVALID"
      ? "The configured event recipient address is invalid. Please contact the event team."
      : "Email submission failed. Please try again later.";
    return jsonNoStore(c, { ok: false, code: "EMAIL_SEND_FAILED", message: publicMessage }, 502);
  }
});

// Collab submission from S.webp tap: requires explicit user consent and all 5 values.
app.post("/api/collab-submit", async (c) => {
  const origin = c.req.header("Origin");
  const requestUrl = new URL(c.req.url);
  if (!origin || origin !== requestUrl.origin) {
    return jsonNoStore(c, { ok: false, code: "ORIGIN_NOT_ALLOWED", message: "Please submit this form from the event website." }, 403);
  }

  if (!c.env.MAIL || !emailPattern.test(c.env.MAIL) || !c.env.GMAIL_USER || !c.env.GMAIL_APP_PASSWORD) {
    return jsonNoStore(c, { ok: false, code: "EMAIL_CONFIGURATION_INCOMPLETE", message: "The event submission service is not configured yet." }, 503);
  }

  const contentType = c.req.header("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonNoStore(c, { ok: false, code: "JSON_REQUIRED" }, 415);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return jsonNoStore(c, { ok: false, code: "INVALID_JSON" }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonNoStore(c, { ok: false, code: "INVALID_INPUT" }, 400);
  }

  const input = body as Record<string, unknown>;
  if (input.consent !== true) {
    return jsonNoStore(c, { ok: false, code: "CONSENT_REQUIRED", message: "Explicit user consent is required before submitting." }, 400);
  }

  const rawGame = cleanField(input.game || "UNKNOWN", 40).toUpperCase();
  const game = allowedCollabGames.has(rawGame) ? rawGame : "UNKNOWN";
  const movieName = cleanField(input.movieName, 160);
  const categoryCode = cleanField(input.categoryCode, 80);
  const gameId = cleanField(input.gameId, 100);
  const gameLevel = cleanField(input.gameLevel, 40);
  const mobileNumber = cleanField(input.mobileNumber, 30);

  if (
    !movieName ||
    !categoryCode ||
    !gameId ||
    !gameLevel ||
    !mobileNumber ||
    /[\r\n]/.test(movieName) ||
    /[\r\n]/.test(categoryCode)
  ) {
    return jsonNoStore(c, {
      ok: false,
      code: "VALIDATION_FAILED",
      error: "All 5 fields are required (movieName, categoryCode, gameId, gameLevel, mobileNumber).",
    }, 400);
  }

  const reference = crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
  const submittedAt = new Date().toISOString();

  try {
    await sendGmailNotice({
      username: c.env.GMAIL_USER,
      appPassword: c.env.GMAIL_APP_PASSWORD,
      recipient: c.env.MAIL,
      subject: `[Collab ${game}] ${movieName} (${categoryCode}) - ${reference}`,
      text: [
        "COLLAB SUBMISSION",
        "",
        "Reference: " + reference,
        "Submitted at: " + submittedAt,
        "Game Option: " + game,
        "Movie / Story Name: " + movieName,
        "Story Category Code: " + categoryCode,
        "Game ID: " + gameId,
        "Game Level: " + gameLevel,
        "Mobile Number: " + mobileNumber,
        "Explicit consent: confirmed",
      ].join("\n"),
    });
    return jsonNoStore(c, { ok: true, reference });
  } catch (error) {
    const code = error instanceof Error ? error.message : "EMAIL_SEND_FAILED";
    console.error(JSON.stringify({ level: "error", code, route: "/api/collab-submit" }));
    return jsonNoStore(c, { ok: false, code: "EMAIL_SEND_FAILED", error: "Failed to send email via SMTP." }, 502);
  }
});

// Private operational test: requires an additional Cloudflare secret.
app.post("/api/email/test", async (c) => {
  const token = c.env.EMAIL_TEST_TOKEN;
  const authorization = c.req.header("Authorization") || "";
  if (!token || authorization !== "Bearer " + token) {
    return jsonNoStore(c, { ok: false, code: "UNAUTHORIZED" }, 401);
  }

  if (!c.env.GMAIL_USER || !c.env.GMAIL_APP_PASSWORD || !c.env.MAIL) {
    return jsonNoStore(c, { ok: false, code: "EMAIL_CONFIGURATION_INCOMPLETE" }, 503);
  }

  try {
    await sendGmailNotice({
      username: c.env.GMAIL_USER,
      appPassword: c.env.GMAIL_APP_PASSWORD,
      recipient: c.env.MAIL,
      subject: "iQOO BGMI Event - Email Integration Test",
      text: [
        "This is an automated test message from the iQOO Esports event website.",
        "",
        "The Cloudflare Worker successfully authenticated with the configured Gmail SMTP account and submitted this test email.",
        "",
        "This message does not represent a player login, selection, reward, or event registration.",
        "",
        "iQOO Esports Event technical test"
      ].join("\n")
    });
    return jsonNoStore(c, { ok: true, message: "Test email accepted by Gmail SMTP and sent to the configured recipient." });
  } catch (error) {
    const code = error instanceof Error ? error.message : "EMAIL_SEND_FAILED";
    console.error(JSON.stringify({ level: "error", code, route: "/api/email/test" }));
    const publicCode = code.startsWith("SMTP_") || code.endsWith("_INVALID") || code.endsWith("_MISSING")
      ? code
      : "EMAIL_SEND_FAILED";
    return jsonNoStore(c, { ok: false, code: publicCode, message: "Email test failed. Check Worker logs for the error code." }, 502);
  }
});

app.post("/api/spin", async (c) => {
  if (c.env.EVENT_ENABLED !== "true") {
    return jsonNoStore(c, { ok: false, code: "EVENT_NOT_ACTIVE", message: "This event is not active yet." }, 503);
  }
  return jsonNoStore(c, { ok: false, code: "REWARD_INTEGRATION_REQUIRED", message: "Official reward integration is not configured." }, 503);
});

app.get("/api/auth/start", (c) => jsonNoStore(c, {
  ok: false,
  code: "OFFICIAL_AUTH_REQUIRED",
  message: "Official BGMI authentication is not configured. No social account credentials are requested or stored."
}, 503));

app.notFound((c) => {
  if (c.req.path === "/api" || c.req.path.startsWith("/api/")) {
    return jsonNoStore(c, { ok: false, code: "NOT_FOUND" }, 404);
  }
  return c.env.ASSETS.fetch(c.req.raw);
});

app.onError((error, c) => {
  console.error(JSON.stringify({ level: "error", message: error.message, path: c.req.path }));
  return jsonNoStore(c, { ok: false, code: "INTERNAL_ERROR" }, 500);
});

export default app;
