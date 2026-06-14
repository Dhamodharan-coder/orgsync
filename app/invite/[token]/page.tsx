"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type InviteInfo = {
  email: string;
  role: string;
  orgName: string;
  orgSlug: string;
  inviterName: string;
  expiresAt: string;
};

type PageState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "valid"; invite: InviteInfo }
  | { status: "accepting" }
  | { status: "accepted"; orgSlug: string };

const ROLE_LABELS: Record<string, string> = {
  OWNER: "Owner",
  MANAGER: "Manager",
  TL: "Team Lead",
  MEMBER: "Member",
};

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();

  const [state, setState] = useState<PageState>({ status: "loading" });

  useEffect(() => {
    fetch(`/api/invites/${token}`)
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) {
          setState({ status: "valid", invite: data.invite });
        } else {
          setState({ status: "error", message: data.error ?? "Invalid invite link." });
        }
      })
      .catch(() => {
        setState({ status: "error", message: "Failed to load invite. Please try again." });
      });
  }, [token]);

  async function handleAccept() {
    setState({ status: "accepting" });
    try {
      const res = await fetch(`/api/invites/${token}`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        // Set this org as the active org so the layout opens it directly
        await fetch("/api/orgs/switch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orgId: data.orgId }),
        });
        setState({ status: "accepted", orgSlug: data.orgSlug });
        router.push("/dashboard");
      } else {
        setState({
          status: "error",
          message: data.error ?? "Failed to accept invite.",
        });
      }
    } catch {
      setState({ status: "error", message: "Something went wrong. Please try again." });
    }
  }

  if (state.status === "loading" || sessionStatus === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500 text-sm">Loading invite…</p>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl text-red-600">Invite Unavailable</CardTitle>
            <CardDescription>{state.message}</CardDescription>
          </CardHeader>
          <CardFooter>
            <Link href="/login" className="w-full inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Go to Login
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (state.status === "accepting" || state.status === "accepted") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500 text-sm">Accepting invitation…</p>
      </div>
    );
  }

  const { invite } = state;
  const roleLabel = ROLE_LABELS[invite.role] ?? invite.role;
  const isLoggedIn = !!session;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-indigo-600 tracking-tight">OrgSync</h1>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">You've been invited!</CardTitle>
            <CardDescription>
              <span className="font-medium text-gray-700">{invite.inviterName}</span> has invited
              you to join{" "}
              <span className="font-medium text-gray-700">{invite.orgName}</span> as a{" "}
              <span className="font-medium text-gray-700">{roleLabel}</span>.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="rounded-md bg-indigo-50 border border-indigo-100 px-4 py-3 text-sm text-indigo-700 space-y-1">
              <p>
                <span className="font-medium">Organization:</span> {invite.orgName}
              </p>
              <p>
                <span className="font-medium">Role:</span> {roleLabel}
              </p>
              <p>
                <span className="font-medium">Invited email:</span> {invite.email}
              </p>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3">
            {isLoggedIn ? (
              <Button
                className="w-full bg-indigo-600 hover:bg-indigo-700"
                onClick={handleAccept}
              >
                Accept Invitation
              </Button>
            ) : (
              <>
                <p className="text-sm text-gray-500 text-center">
                  Create an account or sign in to accept this invitation.
                </p>
                <Link href={`/register?invite=${token}`} className="w-full inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                  Create Account
                </Link>
                <Link href={`/login?invite=${token}`} className="w-full inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Sign In
                </Link>
              </>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
