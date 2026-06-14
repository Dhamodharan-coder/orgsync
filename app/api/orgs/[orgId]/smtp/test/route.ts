import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

type Params = { params: Promise<{ orgId: string }> };

export async function POST(_request: Request, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orgId } = await params;

  const caller = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!caller || (caller.role !== "MANAGER" && caller.role !== "OWNER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { name: true, smtpHost: true, smtpPort: true, smtpUser: true, smtpPass: true, smtpFrom: true },
  });
  if (!org) return NextResponse.json({ error: "Organization not found" }, { status: 404 });

  if (!org.smtpHost || !org.smtpUser || !org.smtpPass) {
    return NextResponse.json({ error: "SMTP not configured" }, { status: 400 });
  }

  try {
    await sendEmail({
      to: session.user.email,
      subject: `Test email from ${org.name}`,
      html: `<p>This is a test email from <strong>${org.name}</strong> via OrgSync SMTP configuration.</p>`,
      orgId,
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[smtp/test] Failed to send test email:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send email" },
      { status: 500 }
    );
  }
}
