import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";

interface Env {
  EVENT_ENABLED?: string;
  EVENT_NAME?: string;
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

app.use("/api/*", cors({
  origin: (origin) => origin || "",
  allowMethods: ["GET", "POST", "OPTIONS"],
  allowHeaders: ["Content-Type"],
  maxAge: 600
}));

app.get("/api/health", (c) => c.json({
  ok: true,
  service: "iqoo-bgmi-event",
  timestamp: new Date().toISOString()
}));

app.get("/api/event", (c) => c.json({
  name: c.env.EVENT_NAME || "iQOO ESPORTS EVENT",
  enabled: c.env.EVENT_ENABLED === "true",
  integrations: {
    authentication: "not-configured",
    rewards: "not-configured",
    emailDelivery: "not-configured"
  }
}));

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

app.notFound((c) => c.json({ ok: false, code: "NOT_FOUND" }, 404));

app.onError((error, c) => {
  console.error(JSON.stringify({ level: "error", message: error.message, path: c.req.path }));
  return c.json({ ok: false, code: "INTERNAL_ERROR" }, 500);
});

export default app;