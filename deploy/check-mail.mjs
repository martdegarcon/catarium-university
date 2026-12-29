import { createTransport } from "nodemailer";
const {
  SMTP_HOST: host,
  SMTP_PORT = "587",
  SMTP_USER: user,
  SMTP_PASSWORD: pass,
  SMTP_FROM: from,
} = process.env;
const port = Number(SMTP_PORT);
if (
  !host ||
  !from ||
  Boolean(user) !== Boolean(pass) ||
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535
) {
  console.error(
    "Check SMTP_HOST, SMTP_PORT, SMTP_FROM and the authentication pair.",
  );
  process.exitCode = 1;
} else {
  const smtp = createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
  });
  try {
    await smtp.verify();
    console.log(
      "SMTP connection and TLS OK.",
      user ? "Authentication OK." : "IP relay mode.",
      "No message sent. Check sender permission and inbox delivery separately.",
    );
  } catch (error) {
    const problems = {
      EAUTH:
        "SMTP authentication failed. Check credentials and allowed authentication method.",
      EDNS: "Check DNS from the application server.",
      ETIMEDOUT: "Check the outbound port, firewall and SMTP response.",
      ECONNECTION: "Check the server address, port and network.",
      ETLS: "Check TLS mode, hostname and CA chain.",
      ESOCKET: "Check the SMTP socket, TLS mode and certificate chain.",
    };
    console.error(
      problems[error.code] ?? "SMTP check failed. Check the mail server logs.",
    );
    process.exitCode = 1;
  } finally {
    smtp.close();
  }
}
