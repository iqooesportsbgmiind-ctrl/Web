import { connect } from "cloudflare:sockets";

const encoder = new TextEncoder();

function base64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function cleanHeader(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export async function sendGmailNotice(args: {
  username: string;
  appPassword: string;
  recipient: string;
  subject: string;
  text: string;
}): Promise<void> {
  const username = args.username.trim();
  const password = args.appPassword.replace(/\s/g, "");
  const recipient = args.recipient.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)) {
    throw new Error("GMAIL_USER_INVALID");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    throw new Error("MAIL_RECIPIENT_INVALID");
  }
  if (!password) throw new Error("GMAIL_APP_PASSWORD_MISSING");

  let socket = connect(
    { hostname: "smtp.gmail.com", port: 587 },
    { secureTransport: "starttls" }
  );
  let reader = socket.readable.getReader();
  let writer = socket.writable.getWriter();
  let buffered = "";

  const readLine = async (): Promise<string> => {
    while (true) {
      const newline = buffered.indexOf("\n");
      if (newline >= 0) {
        const line = buffered.slice(0, newline).replace(/\r$/, "");
        buffered = buffered.slice(newline + 1);
        return line;
      }
      const chunk = await reader.read();
      if (chunk.done) throw new Error("SMTP_CONNECTION_CLOSED");
      buffered += new TextDecoder().decode(chunk.value, { stream: true });
      if (buffered.length > 16384) throw new Error("SMTP_RESPONSE_TOO_LARGE");
    }
  };

  const response = async (): Promise<{ code: number; text: string }> => {
    const first = await readLine();
    const match = first.match(/^(\d{3})([ -])(.*)$/);
    if (!match) throw new Error("SMTP_INVALID_RESPONSE");
    const code = Number(match[1]);
    const lines = [match[3]];
    let separator = match[2];
    while (separator === "-") {
      const line = await readLine();
      const next = line.match(/^(\d{3})([ -])(.*)$/);
      if (!next || Number(next[1]) !== code) throw new Error("SMTP_INVALID_MULTILINE_RESPONSE");
      separator = next[2];
      lines.push(next[3]);
    }
    return { code, text: lines.join(" ") };
  };

  const command = async (value: string, expected: number | number[]) => {
    await writer.write(encoder.encode(value + "\r\n"));
    const result = await response();
    const allowed = Array.isArray(expected) ? expected : [expected];
    if (!allowed.includes(result.code)) throw new Error("SMTP_COMMAND_REJECTED_" + result.code);
    return result;
  };

  try {
    const greeting = await response();
    if (greeting.code !== 220) throw new Error("SMTP_GREETING_REJECTED");

    await command("EHLO iqoo-bgmi-event.local", 250);
    await command("STARTTLS", 220);

    reader.releaseLock();
    writer.releaseLock();
    socket = socket.startTls();
    reader = socket.readable.getReader();
    writer = socket.writable.getWriter();
    buffered = "";

    await command("EHLO iqoo-bgmi-event.local", 250);
    const auth = base64(encoder.encode("\u0000" + username + "\u0000" + password));
    await command("AUTH PLAIN " + auth, 235);
    await command("MAIL FROM:<" + username + ">", 250);
    await command("RCPT TO:<" + recipient + ">", [250, 251]);
    await command("DATA", 354);

    const subject = cleanHeader(args.subject || "iQOO BGMI event notification");
    const body = base64(encoder.encode(args.text)).replace(/.{1,76}/g, "$&\r\n").trimEnd();
    const message = [
      "From: iQOO Esports Event <" + username + ">",
      "To: <" + recipient + ">",
      "Subject: " + subject,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      body.replace(/^\./gm, ".."),
      ".",
      ""
    ].join("\r\n");

    await writer.write(encoder.encode(message));
    const accepted = await response();
    if (accepted.code !== 250) throw new Error("SMTP_MESSAGE_REJECTED_" + accepted.code);
    await command("QUIT", 221);
  } finally {
    try { reader.releaseLock(); } catch { /* already released */ }
    try { writer.releaseLock(); } catch { /* already released */ }
    try { await socket.close(); } catch { /* connection already closed */ }
  }
}
