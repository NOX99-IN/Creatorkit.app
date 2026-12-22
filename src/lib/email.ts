import "server-only";
import net from "node:net";
import tls from "node:tls";
import { randomUUID } from "node:crypto";

export type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

export type SendEmailResult =
  | { sent: true; provider: "smtp" | "resend"; messageId?: string }
  | { sent: false; reason: string };

type SmtpConfig = {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
};

const hasControlChars = (value: string) => /[\r\n]/.test(value);
const isValidEnvelopeAddress = (addr: string) =>
  addr.length > 0 &&
  addr.length <= 254 &&
  !/[\s<>\\\r\n]/.test(addr) &&
  addr.includes("@");

function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM?.trim();
  if (!host || !user || !pass || !from) return null;
  const parsedPort = Number(process.env.SMTP_PORT?.trim() || "587");
  const port =
    Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536
      ? parsedPort
      : 587;
  return { host, port, user, pass, from };
}

function getResendConfig(): { apiKey: string; from: string } | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.SMTP_FROM?.trim();
  if (!apiKey || !from) return null;
  return { apiKey, from };
}

export function isEmailConfigured(): boolean {
  return Boolean(getSmtpConfig() || getResendConfig());
}

function extractAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return (match ? match[1] : value).trim();
}

function encodeHeader(value: string): string {
  const clean = value.replace(/[\r\n]+/g, " ").trim();
  return /^[\x20-\x7E]*$/.test(clean)
    ? clean
    : `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

function dotStuff(body: string): string {
  return body
    .replace(/\r?\n/g, "\r\n")
    .replace(/^\./gm, "..");
}

function buildMimeMessage(input: SendEmailInput, from: string): {
  raw: string;
  messageId: string;
} {
  const domain = extractAddress(from).split("@")[1] || "creatorkit.app";
  const messageId = `<${randomUUID()}@${domain}>`;
  const headers = [
    `From: ${from}`,
    `To: ${input.to}`,
    `Subject: ${encodeHeader(input.subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: ${messageId}`,
    "MIME-Version: 1.0",
  ];
  if (input.replyTo) {
    headers.push(`Reply-To: ${input.replyTo}`);
  }

  if (input.html) {
    const boundary = `ck_${randomUUID().replace(/-/g, "")}`;
    headers.push(
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
    );
    const body = [
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      "Content-Transfer-Encoding: 8bit",
      "",
      input.text,
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      "Content-Transfer-Encoding: 8bit",
      "",
      input.html,
      `--${boundary}--`,
      "",
    ].join("\r\n");
    return { raw: `${headers.join("\r\n")}\r\n\r\n${body}`, messageId };
  }

  headers.push('Content-Type: text/plain; charset="UTF-8"');
  headers.push("Content-Transfer-Encoding: 8bit");
  return { raw: `${headers.join("\r\n")}\r\n\r\n${input.text}\r\n`, messageId };
}

class SmtpClient {
  private buffer = "";
  private waiter: ((response: { code: number; lines: string[] }) => void) | null =
    null;
  private failWaiter: ((error: Error) => void) | null = null;
  private lines: string[] = [];

  constructor(private socket: net.Socket | tls.TLSSocket) {
    this.attach(socket);
  }

  private attach(socket: net.Socket | tls.TLSSocket) {
    this.socket = socket;
    this.socket.setEncoding("utf8");
    this.socket.setTimeout(15000);
    this.socket.on("data", (chunk: string) => this.onData(chunk));
    this.socket.on("error", (err: Error) => {
      if (this.failWaiter) {
        const reject = this.failWaiter;
        this.waiter = null;
        this.failWaiter = null;
        reject(err);
      }
    });
    this.socket.on("timeout", () => {
      const err = new Error("SMTP connection timed out");
      this.socket.destroy(err);
    });
  }

  private onData(chunk: string) {
    this.buffer += chunk;
    let newlineIndex = this.buffer.indexOf("\n");
    while (newlineIndex !== -1) {
      const line = this.buffer.slice(0, newlineIndex).replace(/\r$/, "");
      this.buffer = this.buffer.slice(newlineIndex + 1);
      if (line.length >= 3) {
        this.lines.push(line);
        if (line[3] === " " || line.length === 3) {
          const code = Number(line.slice(0, 3));
          const collected = this.lines;
          this.lines = [];
          if (this.waiter) {
            const resolve = this.waiter;
            this.waiter = null;
            this.failWaiter = null;
            resolve({ code, lines: collected });
          }
        }
      }
      newlineIndex = this.buffer.indexOf("\n");
    }
  }

  readResponse(): Promise<{ code: number; lines: string[] }> {
    return new Promise((resolve, reject) => {
      this.waiter = resolve;
      this.failWaiter = reject;
    });
  }

  async command(line: string, expected: number[]) {
    const responsePromise = this.readResponse();
    this.socket.write(`${line}\r\n`);
    const res = await responsePromise;
    if (!expected.includes(res.code)) {
      throw new Error(`SMTP error ${res.code}`);
    }
    return res;
  }

  sendData(payload: string) {
    this.socket.write(payload);
  }

  async upgradeToTls(host: string) {
    this.socket.removeAllListeners("data");
    this.socket.removeAllListeners("error");
    this.socket.removeAllListeners("timeout");
    const secureSocket = await new Promise<tls.TLSSocket>((resolve, reject) => {
      let settled = false;
      const upgraded = tls.connect(
        {
          socket: this.socket,
          servername: host,
          rejectUnauthorized: true,
        },
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(upgraded);
        },
      );
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        const err = new Error("SMTP STARTTLS handshake timed out");
        upgraded.destroy(err);
        reject(err);
      }, 15000);
      upgraded.once("error", (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        upgraded.destroy();
        reject(err);
      });
    });
    this.buffer = "";
    this.lines = [];
    this.attach(secureSocket);
  }

  close() {
    try {
      this.socket.write("QUIT\r\n");
    } catch {
      // Ignore close errors.
    }
    this.socket.end();
  }
}

async function sendViaSmtp(
  config: SmtpConfig,
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const implicitTls = config.port === 465;
  const isLoopback =
    config.host === "127.0.0.1" ||
    config.host === "localhost" ||
    config.host === "::1";
  const allowInsecureLoopback =
    process.env.SMTP_ALLOW_INSECURE_LOOPBACK === "true" &&
    process.env.NODE_ENV !== "production" &&
    isLoopback;

  const socket = await new Promise<net.Socket | tls.TLSSocket>(
    (resolve, reject) => {
      let settled = false;
      const fail = (err: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        conn.destroy();
        reject(err);
      };
      const conn = implicitTls
        ? tls.connect(
            {
              host: config.host,
              port: config.port,
              servername: config.host,
              rejectUnauthorized: true,
            },
            () => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              conn.off("error", fail);
              resolve(conn);
            },
          )
        : net.createConnection({ host: config.host, port: config.port }, () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            conn.off("error", fail);
            resolve(conn);
          });
      const timer = setTimeout(
        () => fail(new Error("SMTP connect timed out")),
        15000,
      );
      conn.once("error", fail);
    },
  );

  const client = new SmtpClient(socket);
  try {
    const greeting = await client.readResponse();
    if (greeting.code !== 220) {
      throw new Error(`SMTP greeting error ${greeting.code}`);
    }

    const ehloHost = extractAddress(config.from).split("@")[1] || "localhost";
    let ehlo = await client.command(`EHLO ${ehloHost}`, [250]);

    const supportsStartTls = ehlo.lines.some((line) =>
      /\bSTARTTLS\b/i.test(line),
    );
    if (!implicitTls) {
      if (supportsStartTls) {
        await client.command("STARTTLS", [220]);
        await client.upgradeToTls(config.host);
        ehlo = await client.command(`EHLO ${ehloHost}`, [250]);
      } else if (!allowInsecureLoopback) {
        throw new Error(
          "SMTP server does not support STARTTLS; refusing plaintext credentials",
        );
      }
    }

    const authToken = Buffer.from(
      `\0${config.user}\0${config.pass}`,
      "utf8",
    ).toString("base64");
    const supportsPlain = ehlo.lines.some((line) =>
      /\bAUTH\b.*\bPLAIN\b/i.test(line),
    );
    if (supportsPlain) {
      await client.command(`AUTH PLAIN ${authToken}`, [235]);
    } else {
      await client.command("AUTH LOGIN", [334]);
      await client.command(
        Buffer.from(config.user, "utf8").toString("base64"),
        [334],
      );
      await client.command(
        Buffer.from(config.pass, "utf8").toString("base64"),
        [235],
      );
    }

    const fromAddress = extractAddress(config.from);
    const toAddress = extractAddress(input.to);
    if (
      !isValidEnvelopeAddress(fromAddress) ||
      !isValidEnvelopeAddress(toAddress)
    ) {
      throw new Error("Invalid SMTP envelope address");
    }
    await client.command(`MAIL FROM:<${fromAddress}>`, [250]);
    await client.command(`RCPT TO:<${toAddress}>`, [250, 251]);
    await client.command("DATA", [354]);

    const { raw, messageId } = buildMimeMessage(input, config.from);
    const dataPromise = client.readResponse();
    // Always write through client.sendData() so upgraded TLS socket is used after STARTTLS.
    client.sendData(`${dotStuff(raw)}\r\n.\r\n`);
    const dataRes = await dataPromise;
    if (dataRes.code !== 250) {
      throw new Error(`SMTP DATA error ${dataRes.code}`);
    }

    return { sent: true, provider: "smtp", messageId };
  } finally {
    client.close();
  }
}

async function sendViaResend(
  config: { apiKey: string; from: string },
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: [input.to],
      subject: input.subject,
      text: input.text,
      ...(input.html ? { html: input.html } : {}),
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
    }),
  });

  if (!response.ok) {
    return {
      sent: false,
      reason: `Resend API request failed (${response.status})`,
    };
  }

  const data = (await response.json().catch(() => null)) as {
    id?: string;
  } | null;
  return { sent: true, provider: "resend", messageId: data?.id };
}

/**
 * Send a transactional email using SMTP (preferred) or Resend HTTP API fallback.
 * Never throws for missing configuration; returns `{ sent: false, reason }`.
 */
export async function sendEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const smtp = getSmtpConfig();
  const resend = getResendConfig();
  if (!smtp && !resend) {
    return { sent: false, reason: "Email provider not configured" };
  }

  const to = input.to.trim();
  const replyTo = input.replyTo?.trim();
  if (
    !to ||
    hasControlChars(to) ||
    (smtp && hasControlChars(smtp.from)) ||
    (resend && hasControlChars(resend.from)) ||
    (replyTo && hasControlChars(replyTo))
  ) {
    return { sent: false, reason: "Invalid email header value" };
  }

  const sanitized: SendEmailInput = { ...input, to, replyTo };

  if (smtp) {
    try {
      return await sendViaSmtp(smtp, sanitized);
    } catch (error) {
      console.error(
        "[CreatorKit Email] SMTP send failed:",
        error instanceof Error ? error.message : "unknown error",
      );
      if (!resend) {
        return { sent: false, reason: "Failed to send email via SMTP" };
      }
    }
  }

  if (resend) {
    try {
      return await sendViaResend(resend, sanitized);
    } catch (error) {
      console.error(
        "[CreatorKit Email] Resend send failed:",
        error instanceof Error ? error.message : "unknown error",
      );
      return { sent: false, reason: "Failed to send email via Resend" };
    }
  }

  return { sent: false, reason: "Email provider not configured" };
}
