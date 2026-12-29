import { createTransport } from "nodemailer";
import type { Locale } from "@/app/[lang]/dictionaries";

export class MailError extends Error {}
export function mailReady() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_FROM &&
      process.env.NEXTAUTH_URL &&
      (!process.env.SMTP_USER || process.env.SMTP_PASSWORD),
  );
}
export async function sendAccountMail(
  to: string,
  lang: Locale,
  kind: "registration" | "reset",
  value: string,
) {
  if (!mailReady()) throw new MailError();
  const port = Number(process.env.SMTP_PORT || 587);
  const smtp = createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: true,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });
  const [subject, text] = (
    kind === "registration"
      ? {
          ru: [
            "Подтверждение регистрации",
            `Код подтверждения регистрации в Катариуме — ${value}.\n\nВведите его на странице регистрации в течение 10 минут. Если вы не создавали аккаунт, проигнорируйте письмо.`,
          ],
          en: [
            "Confirm your registration",
            `Your Catarium registration code is ${value}. Enter it within 10 minutes. Ignore this email if you did not register.`,
          ],
          zh: [
            "确认注册",
            `您的注册验证码为 ${value}，请在十分钟内输入。若非本人操作，请忽略此邮件。`,
          ],
        }
      : {
          ru: [
            "Восстановление доступа",
            `Чтобы задать новый пароль, откройте одноразовую ссылку в течение 30 минут. Если вы не запрашивали смену пароля, проигнорируйте письмо.\n\n${value}`,
          ],
          en: [
            "Reset your password",
            `Open this single-use link within 30 minutes. Ignore this email if you did not request a password reset.\n\n${value}`,
          ],
          zh: [
            "重置密码",
            `请在三十分钟内打开以下一次性链接。若非本人操作，请忽略此邮件。\n\n${value}`,
          ],
        }
  )[lang];
  try {
    await smtp.sendMail({
      from: process.env.SMTP_FROM,
      to: { address: to, name: "" },
      subject: (lang === "ru" ? "Катариум" : "Catarium") + " · " + subject,
      text,
    });
  } catch {
    throw new MailError();
  }
}
