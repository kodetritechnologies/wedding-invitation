import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/api-guard";
import { createSmtpTransporter, getSmtpConfig } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  return requireSuperAdmin(req, async () => {
    try {
      const body = await req.json().catch(() => ({}));
      const overrides = body.smtp
        ? {
            host: body.smtp.host,
            port: body.smtp.port,
            secure: body.smtp.secure,
            user: body.smtp.user,
            pass: body.smtp.pass || undefined,
            fromEmail: body.smtp.fromEmail,
            fromName: body.smtp.fromName,
          }
        : undefined;

      const config = await getSmtpConfig(overrides);
      const transporter = createSmtpTransporter(config);
      await transporter.verify();

      const testEmail = typeof body.testEmail === "string" ? body.testEmail.trim() : "";
      if (testEmail) {
        await transporter.sendMail({
          from: `"${config.fromName}" <${config.fromEmail}>`,
          to: testEmail,
          subject: `${config.fromName} — SMTP Test Email`,
          text: `SMTP connection verified successfully via ${config.host}:${config.port}.`,
        });
      }

      return NextResponse.json({
        success: true,
        message: testEmail
          ? `SMTP verified and test email sent to ${testEmail}!`
          : `SMTP connection verified (${config.host}:${config.port})!`,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "SMTP verification failed";
      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
  });
}
