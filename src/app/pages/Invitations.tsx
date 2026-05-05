import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Check, X, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";

type Invitation = {
  id: string;
  team_id: string;
  inviter_id: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string | null;
  team: { name: string; tag: string | null; tournament_id: string; captain_id: string } | null;
  inviter: { display_name: string; username: string } | null;
};

export function Invitations() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from("invitations")
      .select("id, team_id, inviter_id, status, created_at")
      .eq("invitee_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    const teamIds = Array.from(new Set((data ?? []).map((i) => i.team_id)));
    const inviterIds = Array.from(new Set((data ?? []).map((i) => i.inviter_id)));

    const [{ data: teams }, { data: users }] = await Promise.all([
      teamIds.length
        ? supabase.from("teams").select("id, name, tag, tournament_id, captain_id").in("id", teamIds)
        : Promise.resolve({ data: [] as any[] }),
      inviterIds.length
        ? supabase.from("users").select("id, display_name, username").in("id", inviterIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const tMap = new Map((teams ?? []).map((t: any) => [t.id, t]));
    const uMap = new Map((users ?? []).map((u: any) => [u.id, u]));

    setItems(((data ?? []) as any[]).map((i) => ({
      ...i, team: tMap.get(i.team_id) ?? null, inviter: uMap.get(i.inviter_id) ?? null,
    })));
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`invs-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "invitations", filter: `invitee_id=eq.${user.id}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, load]);

  const handleAccept = async (inv: Invitation) => {
    if (!user || !inv.team) return;
    // Add to team_members
    const { error: memErr } = await supabase
      .from("team_members").insert({ team_id: inv.team_id, user_id: user.id, role: "player" });
    if (memErr) { toast.error(memErr.message); return; }
    await supabase.from("invitations").update({ status: "accepted" }).eq("id", inv.id);
    toast.success(`Joined ${inv.team.name}!`);
    navigate(`/tournaments/${inv.team.tournament_id}/lobby`);
  };

  const handleReject = async (inv: Invitation) => {
    const { error } = await supabase.from("invitations").update({ status: "rejected" }).eq("id", inv.id);
    if (error) toast.error(error.message); else { toast.info("Invitation declined"); load(); }
  };

  if (!user) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Login required.</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <Bell className="h-7 w-7 text-[#00d4ff]" />
        <div>
          <h1 className="font-['Orbitron',sans-serif] text-3xl">Invitations</h1>
          <p className="text-sm text-muted-foreground">Team invites waiting for you</p>
        </div>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-muted-foreground">Loading...</Card>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">No pending invitations.</Card>
      ) : (
        <div className="space-y-3">
          {items.map((inv) => (
            <Card key={inv.id} className="p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#00d4ff] to-[#a855f7] flex items-center justify-center">
                    <Trophy className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium truncate">{inv.team?.name ?? "Team"} {inv.team?.tag && <Badge variant="secondary" className="ml-1">{inv.team.tag}</Badge>}</div>
                    <div className="text-xs text-muted-foreground truncate">From @{inv.inviter?.username}</div>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button size="sm" onClick={() => handleAccept(inv)} className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">
                    <Check className="h-4 w-4 mr-1" /> Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleReject(inv)}>
                    <X className="h-4 w-4 mr-1" /> Decline
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
