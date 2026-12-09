import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";
import { dbConnect } from "@/lib/dbConnect";
import SiteSettings from "@/models/SiteSettings";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
}

export async function getSmtpConfig(overrides?: Partial<SmtpConfig>): Promise<SmtpConfig> {
  await dbConnect();
  const settings = await SiteSettings.findOne().select("smtp siteName").lean();
  const dbSmtp = settings?.smtp || {};

  const host = (overrides?.host ?? dbSmtp.host ?? process.env.MAIL_HOST ?? "").trim();
  const port = Number(overrides?.port ?? dbSmtp.port ?? process.env.MAIL_PORT ?? 587) || 587;
  const secure = port === 465;
  const user = (overrides?.user ?? dbSmtp.user ?? process.env.MAIL_EMAIL ?? "").trim();
  const pass = (overrides?.pass ?? dbSmtp.pass ?? process.env.MAIL_PASSWORD ?? "").trim();
  const fromEmail = (overrides?.fromEmail ?? dbSmtp.fromEmail ?? user).trim();
  const fromName = (
    overrides?.fromName ??
    dbSmtp.fromName ??
    settings?.siteName ??
    process.env.APP_NAME ??
    "Mangal Patrika"
  ).trim();

  if (!host || !user || !pass) {
    throw new Error(
      "SMTP credentials are not configured in Super Admin Settings or .env"
    );
  }

  return { host, port, secure, user, pass, fromEmail, fromName };
}

export function createSmtpTransporter(config: SmtpConfig) {
  const isImplicitSsl = config.port === 465;
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: isImplicitSsl,
    ...(config.port === 587 ? { requireTLS: true } : {}),
    auth: { user: config.user, pass: config.pass },
  });
}

export async function sendOtpEmail(to: string, otp: string): Promise<void> {
  const config = await getSmtpConfig();
  const appName = config.fromName || "Mangal Patrika";
  const transporter = createSmtpTransporter(config);

  const settings = await SiteSettings.findOne()
    .select("logoUrl footerLogoUrl")
    .lean<{ logoUrl?: string; footerLogoUrl?: string } | null>();
  const rawLogo =
    settings?.footerLogoUrl ||
    settings?.logoUrl ||
    "/uploads/templates/footer-logo.png";

  let logoSrc = "";
  const attachments: Array<{ filename: string; path: string; cid: string }> = [];

  if (/^https?:\/\//i.test(rawLogo)) {
    logoSrc = rawLogo;
  } else {
    const cleanRel = rawLogo.replace(/^\/+/, "");
    const localLogoPath = path.join(process.cwd(), "public", cleanRel);
    if (fs.existsSync(localLogoPath)) {
      logoSrc = "cid:website-logo";
      attachments.push({
        filename: path.basename(localLogoPath),
        path: localLogoPath,
        cid: "website-logo",
      });
    } else {
      const fallbackPath = path.join(
        process.cwd(),
        "public",
        "uploads",
        "templates",
        "footer-logo.png"
      );
      if (fs.existsSync(fallbackPath)) {
        logoSrc = "cid:website-logo";
        attachments.push({
          filename: "footer-logo.png",
          path: fallbackPath,
          cid: "website-logo",
        });
      }
    }
  }

  const headerLogoHtml = logoSrc
    ? `<img src="${logoSrc}" alt="${appName}" style="max-height: 52px; width: auto; display: inline-block; margin-bottom: 6px;" />`
    : "";

  const html = `
    <div style="font-family: 'Poppins', Arial, sans-serif; background-color: #FAF4EB; padding: 32px 16px; color: #1c1917;">
      <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #EADBCE; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(107, 13, 20, 0.08);">
        <div style="height: 4px; background: linear-gradient(90deg, #6B0D14, #D6A64B, #6B0D14);"></div>
        <div style="background: #6B0D14; padding: 20px 24px; text-align: center;">
          ${headerLogoHtml}
          <h1 style="margin: 0; font-size: 18px; font-weight: 600; color: #FDF2D0; letter-spacing: 0.5px;">
            ${appName}
          </h1>
        </div>
        <div style="padding: 28px 24px; text-align: center;">
          <p style="margin: 0 0 12px; font-size: 14px; color: #57534e;">
            Your verification OTP for account login:
          </p>
          <div style="display: inline-block; margin: 12px 0 18px; padding: 14px 32px; background: #FAF4EB; border: 2px dashed #D6A64B; border-radius: 12px; font-size: 28px; font-weight: 700; letter-spacing: 8px; color: #6B0D14;">
            ${otp}
          </div>
          <p style="margin: 0; font-size: 12px; color: #78716c;">
            This OTP is valid for <strong>10 minutes</strong>. Please do not share it with anyone.
          </p>
        </div>
        <div style="padding: 14px 24px; background: #FAF4EB; border-top: 1px solid #EADBCE; text-align: center; font-size: 11px; color: #78716c;">
          &copy; ${new Date().getFullYear()} ${appName}. All rights reserved.
        </div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"${appName}" <${config.fromEmail}>`,
    to,
    subject: `${otp} is your ${appName} Login OTP`,
    text: `Your ${appName} login OTP is ${otp}. It is valid for 10 minutes.`,
    html,
    ...(attachments.length > 0 ? { attachments } : {}),
  });
}
