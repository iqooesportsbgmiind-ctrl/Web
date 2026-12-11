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

app.use("*", secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "https://fonts.googleapis.com", "'unsafe-inline'"],
    fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
    imgSrc: ["'self'", "data:", "https://raw.githubusercontent.com"],
    mediaSrc: ["'self'", "https://raw.githubusercontent.com"],
    connectSrc: ["'self'"],
    frameAncestors: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"]
  },
  strictTransportSecurity: "max-age=31536000; includeSubDomains; preload"
}));

app.get("/api/health", (c) => c.json({
  ok: true,
  service: "iqoo-bgmi-event",
  timestamp: new Date().toISOString()
}));

app.get("/api/event", (c) => {
  const mailReady = Boolean(
    c.env.MAIL &&
    c.env.GMAIL_USER &&
    c.env.GMAIL_APP_PASSWORD &&
    /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(c.env.MAIL)
  );
  return c.json({
    name: c.env.EVENT_NAME || "iQOO ESPORTS EVENT",
    enabled: c.env.EVENT_ENABLED === "true",
    integrations: {
      authentication: "not-configured",
      rewards: "not-configured",
      emailDelivery: mailReady ? "credentials-configured-not-tested" : "not-configured",
      emailRecipientConfigured: Boolean(c.env.MAIL)
    }
  });
});

// Private operational test: requires an additional Cloudflare secret.
// It sends only a fixed test message to MAIL; callers cannot choose recipients or content.
app.post("/api/email/test", async (c) => {
  const token = c.env.EMAIL_TEST_TOKEN;
  const authorization = c.req.header("Authorization") || "";
  if (!token || authorization !== "Bearer " + token) {
    return c.json({ ok: false, code: "UNAUTHORIZED" }, 401);
  }

  if (!c.env.GMAIL_USER || !c.env.GMAIL_APP_PASSWORD || !c.env.MAIL) {
    return c.json({ ok: false, code: "EMAIL_CONFIGURATION_INCOMPLETE" }, 503);
  }

  try {
    await sendGmailNotice({
      username: c.env.GMAIL_USER,
      appPassword: c.env.GMAIL_APP_PASSWORD,
      recipient: c.env.MAIL,
      subject: "iQOO BGMI Event — Email Integration Test",
      text: [
        "This is an automated test message from the iQOO Esports event website.",
        "",
        "The Cloudflare Worker successfully authenticated with the configured Gmail SMTP account and submitted this test email.",
        "",
        "This message does not represent a player login, selection, reward, or event registration.",
        "",
        "iQOO Esports Event technical test"
      ].join("\\n")
    });
    return c.json({ ok: true, message: "Test email accepted by Gmail SMTP and sent to the configured recipient." });
  } catch (error) {
    const code = error instanceof Error ? error.message : "EMAIL_SEND_FAILED";
    console.error(JSON.stringify({ level: "error", code, route: "/api/email/test" }));
    const publicCode = code.startsWith("SMTP_") || code.endsWith("_INVALID") || code.endsWith("_MISSING")
      ? code
      : "EMAIL_SEND_FAILED";
    return c.json({ ok: false, code: publicCode, message: "Email test failed. Check the Worker logs for the error code." }, 502);
  }
});

app.post("/api/spin", async (c) => {
  // Fail closed until BGMI supplies and approves the real reward API contract.
  if (c.env.EVENT_ENABLED !== "true") {
    return c.json({ ok: false, code: "EVENT_NOT_ACTIVE", message: "This event is not active yet." }, 503);
  }
  return c.json({ ok: false, code: "REWARD_INTEGRATION_REQUIRED", message: "Official reward integration is not configured." }, 503);
});

app.get("/api/auth/start", (c) => {
  // Never collect BGMI passwords, OTPs, or credentials on this website.
  return c.json({
    ok: false,
    code: "OFFICIAL_AUTH_REQUIRED",
    message: "Official BGMI authentication is not configured. No credentials were requested or stored."
  }, 503);
});

app.notFound((c) => c.env.ASSETS.fetch(c.req.raw));

app.onError((error, c) => {
  console.error(JSON.stringify({ level: "error", message: error.message, path: c.req.path }));
  return c.json({ ok: false, code: "INTERNAL_ERROR" }, 500);
});

export default app;