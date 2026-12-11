// app/api/contact/mailer.ts
import nodemailer, { type Transporter } from "nodemailer";
import type { ContactConfig } from "./config";

// One fresh connection per message. On Vercel a pooled connection outlives the request, goes stale while the
// function sleeps and makes the next sendMail hang until the platform kills it (504). Short timeouts keep a
// bad SMTP setting from looking like a hung server.
export const getTransporter = (config: ContactConfig): Transporter => {
  if (config.mode !== "email") {
    throw new Error("Internal error: tried to send an email in mock mode.");
  }
  const { smtp } = config;
  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    requireTLS: smtp.requireTLS,
    connectionTimeout: 6_000,
    greetingTimeout: 6_000,
    socketTimeout: 10_000,
    auth: smtp.user && smtp.password ? { user: smtp.user, pass: smtp.password } : undefined,
    tls: smtp.tlsServername ? { servername: smtp.tlsServername } : undefined,
  });
};
