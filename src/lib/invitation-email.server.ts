import { supabaseAdmin as admin } from "@/integrations/supabase/client.server";

export type InvitationEmailResult = { sent: boolean; reason: "" | "not_published" | "has_account" | "unavailable" };

/**
 * Emails the invited person a link that lets them choose a password. The role itself is never in the
 * link: it is applied on the server once they sign in with the invited, confirmed address.
 */
export async function sendInvitationEmail(email: string): Promise<InvitationEmailResult> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const redirectTo = `${new URL(getRequest().url).origin}/reset-password`;
    const invited = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });
    if (!invited.error) return { sent: true, reason: "" };
    // Someone invited earlier who never finished: send a fresh link to choose a password.
    if (invited.error.code === "email_exists" || invited.error.status === 422) {
      const again = await admin.auth.resetPasswordForEmail(email, { redirectTo });
      if (!again.error) return { sent: true, reason: "" };
      console.error("[invitation] renewal email failed", again.error.message);
      return { sent: false, reason: "unavailable" };
    }
    console.error("[invitation] email failed", invited.error.message);
    return { sent: false, reason: "unavailable" };
  } catch (error) {
    console.error("[invitation] email unavailable", error instanceof Error ? error.message : error);
    return { sent: false, reason: "unavailable" };
  }
}
