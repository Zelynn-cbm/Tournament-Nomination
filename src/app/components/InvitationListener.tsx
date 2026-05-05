import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";

type IncomingInvite = {
  id: string;
  team_id: string;
  inviter_id: string;
  team: { name: string; tag: string | null; tournament_id: string } | null;
  inviter: { display_name: string; username: string } | null;
};

/**
 * Global listener: shows a realtime popup whenever a pending invitation
 * arrives for the current user. Accept => joins team_members and goes to lobby.
 */
export function InvitationListener() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [invite, setInvite] = useState<IncomingInvite | null>(null);
  const [busy, setBusy] = useState(false);

  const hydrate = useCallback(async (inviteId: string) => {
    const { data: inv } = await supabase
      .from("invitations")
      .select("id, team_id, inviter_id, status")
      .eq("id", inviteId)
      .maybeSingle();
    if (!inv || inv.status !== "pending") return;

    const [{ data: team }, { data: inviter }] = await Promise.all([
      supabase.from("teams").select("name, tag, tournament_id").eq("id", inv.team_id).maybeSingle(),
      supabase.from("users").select("display_name, username").eq("id", inv.inviter_id).maybeSingle(),
    ]);
    setInvite({
      id: inv.id,
      team_id: inv.team_id,
      inviter_id: inv.inviter_id,
      team: team as IncomingInvite["team"],
      inviter: inviter as IncomingInvite["inviter"],
    });
  }, []);

  // Load most recent pending invite on mount
  useEffect(() => {
    if (!user) return;
    supabase
      .from("invitations")
      .select("id")
      .eq("invitee_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => { if (data) hydrate(data.id); });
  }, [user, hydrate]);

  // Realtime subscribe
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`invite-listener-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "invitations", filter: `invitee_id=eq.${user.id}` },
        (payload) => {
          const row = payload.new as { id: string; status: string };
          if (row.status === "pending") hydrate(row.id);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, hydrate]);

  const handleAccept = async () => {
    if (!invite || !user) return;
    setBusy(true);

    // Already in team? skip insert.
    const { data: existing } = await supabase
      .from("team_members")
      .select("id")
      .eq("team_id", invite.team_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existing) {
      const { error } = await supabase
        .from("team_members")
        .insert({ team_id: invite.team_id, user_id: user.id, role: "player" });
      if (error) { setBusy(false); toast.error(error.message); return; }
    }

    await supabase.from("invitations").update({ status: "accepted" }).eq("id", invite.id);
    setBusy(false);
    toast.success(`Joined ${invite.team?.name ?? "team"}!`);
    const tid = invite.team?.tournament_id;
    setInvite(null);
    if (tid) navigate(`/tournaments/${tid}/lobby`);
  };

  const handleReject = async () => {
    if (!invite) return;
    setBusy(true);
    await supabase.from("invitations").update({ status: "rejected" }).eq("id", invite.id);
    setBusy(false);
    toast.info("Invitation declined");
    setInvite(null);
  };

  if (!user || !invite) return null;

  return (
    <Dialog open={!!invite} onOpenChange={(v) => !v && setInvite(null)}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-['Orbitron',sans-serif] flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#00d4ff]" /> Team Invitation
          </DialogTitle>
          <DialogDescription>You've been invited to join a team.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div>
            <div className="text-xs text-muted-foreground">Team</div>
            <div className="text-lg font-medium">
              {invite.team?.name ?? "—"}{" "}
              {invite.team?.tag && <Badge variant="secondary" className="ml-1">{invite.team.tag}</Badge>}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Captain</div>
            <div className="text-sm">
              {invite.inviter?.display_name ?? "—"}{" "}
              <span className="text-muted-foreground">@{invite.inviter?.username}</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Accepting will add you to the team and bring you straight to the lobby — no registration form needed.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" disabled={busy} onClick={handleReject}>
            <X className="h-4 w-4 mr-1" /> Reject
          </Button>
          <Button
            disabled={busy}
            onClick={handleAccept}
            className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0"
          >
            <Check className="h-4 w-4 mr-1" /> Accept
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
