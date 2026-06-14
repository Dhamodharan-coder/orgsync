import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
};

function getSystemSmtpConfig(): SmtpConfig {
  const provider = (process.env.EMAIL_PROVIDER ?? "smtp").toLowerCase();

  switch (provider) {
    case "gmail":
      return {
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        user: process.env.GMAIL_USER ?? "",
        pass: process.env.GMAIL_APP_PASSWORD ?? "",
        from: process.env.GMAIL_USER ?? "noreply@orgsync.app",
      };

    case "outlook":
      return {
        host: "smtp.office365.com",
        port: 587,
        secure: false,
        user: process.env.OUTLOOK_USER ?? "",
        pass: process.env.OUTLOOK_PASSWORD ?? "",
        from: process.env.OUTLOOK_USER ?? "noreply@orgsync.app",
      };

    case "sendgrid":
      return {
        host: "smtp.sendgrid.net",
        port: 587,
        secure: false,
        user: process.env.SENDGRID_USER ?? "apikey",
        pass: process.env.SENDGRID_API_KEY ?? "",
        from: process.env.SMTP_FROM ?? "noreply@orgsync.app",
      };

    case "mailgun":
      return {
        host: `smtp.mailgun.org`,
        port: 587,
        secure: false,
        user: process.env.MAILGUN_USER ?? "",
        pass: process.env.MAILGUN_PASSWORD ?? "",
        from: `noreply@${process.env.MAILGUN_DOMAIN ?? "orgsync.app"}`,
      };

    case "smtp":
    default:
      return {
        host: process.env.SMTP_HOST ?? "",
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: Number(process.env.SMTP_PORT ?? 587) === 465,
        user: process.env.SMTP_USER ?? "",
        pass: process.env.SMTP_PASS ?? "",
        from: process.env.SMTP_FROM ?? "noreply@orgsync.app",
      };
  }
}

async function getTransporter(orgId?: string): Promise<{ transport: nodemailer.Transporter; from: string }> {
  if (orgId) {
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      select: { smtpHost: true, smtpPort: true, smtpUser: true, smtpPass: true, smtpFrom: true },
    });

    if (org?.smtpHost && org?.smtpUser && org?.smtpPass) {
      const port = org.smtpPort ?? 587;
      return {
        transport: nodemailer.createTransport({
          host: org.smtpHost,
          port,
          secure: port === 465,
          auth: { user: org.smtpUser, pass: org.smtpPass },
        }),
        from: org.smtpFrom ?? org.smtpUser,
      };
    }
  }

  const cfg = getSystemSmtpConfig();
  return {
    transport: nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
    }),
    from: cfg.from,
  };
}

export async function sendEmail({
  to,
  subject,
  html,
  orgId,
}: {
  to: string;
  subject: string;
  html: string;
  orgId?: string;
}) {
  const { transport, from } = await getTransporter(orgId);
  await transport.sendMail({ from, to, subject, html });
}

export async function sendInviteEmail({
  to,
  orgName,
  inviterName,
  inviteUrl,
  role,
  orgId,
}: {
  to: string;
  orgName: string;
  inviterName: string;
  inviteUrl: string;
  role: string;
  orgId?: string;
}) {
  const roleLabel =
    role === "MANAGER" ? "Manager" : role === "TL" ? "Team Lead" : "Member";

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>You're invited to ${orgName}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#4f46e5;padding:32px 40px;">
              <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:700;letter-spacing:-0.5px;">OrgSync</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="margin:0 0 16px;color:#111827;font-size:22px;">You've been invited!</h2>
              <p style="margin:0 0 16px;color:#374151;font-size:15px;line-height:1.6;">
                <strong>${inviterName}</strong> has invited you to join <strong>${orgName}</strong> as a <strong>${roleLabel}</strong>.
              </p>
              <p style="margin:0 0 32px;color:#6b7280;font-size:14px;line-height:1.6;">
                Click the button below to accept the invitation. This invite link expires in 7 days.
              </p>
              <a href="${inviteUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:6px;font-size:15px;font-weight:600;">
                Accept Invitation
              </a>
              <p style="margin:32px 0 0;color:#9ca3af;font-size:13px;">
                Or copy this link into your browser:<br/>
                <a href="${inviteUrl}" style="color:#4f46e5;word-break:break-all;">${inviteUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 40px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                If you didn't expect this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  await sendEmail({
    to,
    subject: `You've been invited to join ${orgName} on OrgSync`,
    html,
    orgId,
  });
}
