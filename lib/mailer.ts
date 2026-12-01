import nodemailer from "nodemailer";

function getTransporter() {
  const host = process.env.MAIL_HOST;
  const port = Number(process.env.MAIL_PORT || 587);
  const secure =
    process.env.MAIL_SECURE !== undefined
      ? process.env.MAIL_SECURE === "true"
      : port === 465;
  const user = process.env.MAIL_EMAIL;
  const pass = process.env.MAIL_PASSWORD;

  if (!host || !user || !pass) {
    throw new Error("Email credentials (MAIL_HOST, MAIL_EMAIL, MAIL_PASSWORD) are not configured in .env");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

export async function sendOtpEmail(to: string, otp: string): Promise<void> {
  const appName = process.env.APP_NAME || "Mangal Patrika";
  const fromEmail = process.env.MAIL_EMAIL;
  const transporter = getTransporter();

  const html = `
    <div style="font-family: 'Poppins', Arial, sans-serif; background-color: #FAF4EB; padding: 32px 16px; color: #1c1917;">
      <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #EADBCE; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(107, 13, 20, 0.08);">
        <div style="height: 4px; background: linear-gradient(90deg, #6B0D14, #D6A64B, #6B0D14);"></div>
        <div style="background: #6B0D14; padding: 20px 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px; font-weight: 600; color: #FDF2D0; letter-spacing: 0.5px;">
            ${appName}
          </h1>
        </div>
        <div style="padding: 28px 24px; text-align: center;">
          <p style="margin: 0 0 12px; font-size: 14px; color: #57534e;">
            Aapke account login ke liye verification OTP:
          </p>
          <div style="display: inline-block; margin: 12px 0 18px; padding: 14px 32px; background: #FAF4EB; border: 2px dashed #D6A64B; border-radius: 12px; font-size: 28px; font-weight: 700; letter-spacing: 8px; color: #6B0D14;">
            ${otp}
          </div>
          <p style="margin: 0; font-size: 12px; color: #78716c;">
            Ye OTP <strong>10 minutes</strong> ke liye valid hai. Isse kisi ke saath share na karein.
          </p>
        </div>
        <div style="padding: 14px 24px; background: #FAF4EB; border-top: 1px solid #EADBCE; text-align: center; font-size: 11px; color: #78716c;">
          &copy; ${new Date().getFullYear()} ${appName}. All rights reserved.
        </div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"${appName}" <${fromEmail}>`,
    to,
    subject: `${otp} is your ${appName} Login OTP`,
    text: `Your ${appName} login OTP is ${otp}. It is valid for 10 minutes.`,
    html,
  });
}
