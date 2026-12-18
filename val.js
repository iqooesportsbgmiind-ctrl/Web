const clean = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function handleCollabSubmit(request, env) {
  if (request.method !== 'POST') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const payload = {
    game: clean(body?.game || 'UNKNOWN', 40),
    movieName: clean(body?.movieName, 160),
    categoryCode: clean(body?.categoryCode, 80),
    gameId: clean(body?.gameId, 100),
    gameLevel: clean(body?.gameLevel, 40),
    mobileNumber: clean(body?.mobileNumber, 30),
  };

  if (!payload.movieName || !payload.categoryCode || !payload.gameId || !payload.gameLevel || !payload.mobileNumber) {
    return Response.json({ ok: false, error: 'All 5 fields are required' }, { status: 400 });
  }

  if (!env?.MAIL || !env?.GMAIL_APP_PASSWORD || !env?.GMAIL_USER) {
    return Response.json(
      { ok: false, error: 'Missing MAIL, GMAIL_APP_PASSWORD, or GMAIL_USER binding' },
      { status: 500 }
    );
  }

  // Workers runtime does not expose Nodemailer's raw SMTP transport directly over fetch().
  // Forward to your SMTP relay/endpoint, or swap this block for a socket-capable SMTP client.
  if (env.SMTP_RELAY_URL) {
    const relayRes = await fetch(env.SMTP_RELAY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(env.SMTP_RELAY_TOKEN ? { Authorization: `Bearer ${env.SMTP_RELAY_TOKEN}` } : {}),
      },
      body: JSON.stringify({
        to: env.GMAIL_USER,
        from: env.MAIL,
        subject: `[Collab ${payload.game}] ${payload.movieName} (${payload.categoryCode})`,
        payload,
      }),
    });

    if (!relayRes.ok) {
      return Response.json(
        { ok: false, error: `SMTP relay failed (${relayRes.status})` },
        { status: 502 }
      );
    }
    return Response.json({ ok: true });
  }

  return Response.json(
    {
      ok: false,
      error: 'Worker SMTP transport not configured (set SMTP_RELAY_URL or use socket SMTP)',
    },
    { status: 501 }
  );
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/collab-submit') {
      return handleCollabSubmit(request, env, ctx);
    }
    return new Response('Not found', { status: 404 });
  },
};
