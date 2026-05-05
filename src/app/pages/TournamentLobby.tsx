import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, Users, Crown, X, CreditCard, CheckCircle, Clock, AlertCircle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";
import { useFriends } from "../hooks/useFriends";
import { FriendProfilePopup } from "../components/FriendProfilePopup";
import { isOnline } from "../lib/presence";
import type { Database } from "@/integrations/supabase/types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Team = Database["public"]["Tables"]["teams"]["Row"];
type Registration = Database["public"]["Tables"]["registrations"]["Row"];
type Payment = Database["public"]["Tables"]["payments"]["Row"];

type Member = {
  id: string;
  user_id: string;
  role: string;
  user: { id: string; display_name: string; username: string; avatar_url: string | null; last_seen: string | null } | null;
};

export function TournamentLobby() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { friends } = useFriends();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [registration, setRegistration] = useState<Registration | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [popupId, setPopupId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id || !user) return;
    setLoading(true);

    const { data: t } = await supabase.from("tournaments").select("*").eq("id", id).maybeSingle();
    setTournament(t as Tournament | null);

    // find user's team in this tournament (captain or member)
    const { data: myMemberships } = await supabase
      .from("team_members").select("team_id").eq("user_id", user.id);
    const teamIds = (myMemberships ?? []).map((m) => m.team_id);
    let myTeam: Team | null = null;
    if (teamIds.length) {
      const { data: t2 } = await supabase
        .from("teams").select("*").in("id", teamIds).eq("tournament_id", id).maybeSingle();
      myTeam = t2 as Team | null;
    }
    setTeam(myTeam);

    if (myTeam) {
      const [{ data: reg }, { data: ms }] = await Promise.all([
        supabase.from("registrations").select("*").eq("team_id", myTeam.id).maybeSingle(),
        supabase.from("team_members").select("id, user_id, role").eq("team_id", myTeam.id),
      ]);
      setRegistration(reg as Registration | null);

      const userIds = (ms ?? []).map((m) => m.user_id);
      const { data: users } = await supabase
        .from("users").select("id, display_name, username, avatar_url, last_seen").in("id", userIds);
      const userMap = new Map((users ?? []).map((u) => [u.id, u]));
      setMembers(((ms ?? []) as { id: string; user_id: string; role: string }[]).map((m) => ({
        ...m, user: userMap.get(m.user_id) ?? null,
      })));

      if (reg) {
        const { data: pay } = await supabase
          .from("payments").select("*").eq("registration_id", reg.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
        setPayment(pay as Payment | null);
      }
    }
    setLoading(false);
  }, [id, user]);

  useEffect(() => { load(); }, [load]);

  // Realtime invalidate
  useEffect(() => {
    if (!team) return;
    const channel = supabase
      .channel(`lobby-${team.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "team_members", filter: `team_id=eq.${team.id}` }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "registrations", filter: `team_id=eq.${team.id}` }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [team, load]);

  if (loading) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Loading...</div>;
  }
  if (!tournament) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Tournament not found.</div>;
  }
  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">Login required.</p>
        <Button onClick={() => navigate("/login")}>Login</Button>
      </div>
    );
  }
  if (!team) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">You are not part of any team in this tournament.</p>
        <Button onClick={() => navigate(`/tournaments/${id}`)}>Back to Tournament</Button>
      </div>
    );
  }

  const isCaptain = team.captain_id === user.id;
  const isFull = members.length >= tournament.team_size;
  const regStatus = registration?.status ?? "pending";
  const payStatus = payment?.status ?? "none";
  const canEnter = regStatus === "confirmed" && payStatus === "approved";

  const handleRemoveMember = async (memberId: string, memberUserId: string) => {
    if (memberUserId === team.captain_id) { toast.error("Captain can't be removed"); return; }
    const { error } = await supabase.from("team_members").delete().eq("id", memberId);
    if (error) toast.error(error.message); else { toast.info("Member removed"); load(); }
  };


  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-6xl">
        <Button variant="ghost" onClick={() => navigate(`/tournaments/${id}`)} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-['Orbitron',sans-serif] text-3xl md:text-4xl mb-2">Team Lobby</h1>
          <p className="text-muted-foreground">{tournament.name}</p>
        </motion.div>

        {/* Step status bar */}
        <Card className="p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-3">
          <StepRow icon={CheckCircle} label="Registration" status={regStatus} />
          <StepRow icon={CreditCard} label="Payment" status={payStatus} />
          <StepRow icon={Users} label="Lobby Access" status={canEnter ? "approved" : "locked"} />
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* MEMBERS */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-sm text-muted-foreground">Team</div>
                  <div className="text-xl font-['Orbitron',sans-serif]">{team.name} {team.tag && <span className="text-muted-foreground">[{team.tag}]</span>}</div>
                </div>
                <Badge className={isFull ? "bg-[#10b981]/20 text-[#10b981]" : "bg-[#f59e0b]/20 text-[#f59e0b]"}>
                  {members.length}/{tournament.team_size}
                </Badge>
              </div>

              <div className="space-y-2">
                {Array.from({ length: tournament.team_size }).map((_, idx) => {
                  const m = members[idx];
                  if (!m) {
                    return (
                      <div key={idx} className="p-4 rounded-lg bg-secondary/30 border border-dashed border-border text-center text-sm text-muted-foreground">
                        Empty slot
                      </div>
                    );
                  }
                  const u = m.user;
                  const online = isOnline(u?.last_seen);
                  return (
                    <div key={m.id} className="p-3 bg-secondary rounded-lg flex items-center justify-between cursor-pointer hover:bg-secondary/80" onClick={() => u && setPopupId(u.id)}>
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar className="h-10 w-10">
                            {u?.avatar_url && <AvatarImage src={u.avatar_url} />}
                            <AvatarFallback className="bg-gradient-to-br from-[#00d4ff] to-[#a855f7] text-white">
                              {(u?.display_name ?? "?").slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background ${online ? "bg-[#10b981]" : "bg-muted-foreground"}`} />
                        </div>
                        <div>
                          <div className="font-medium flex items-center gap-1">{u?.display_name} {m.user_id === team.captain_id && <Crown className="h-3 w-3 text-[#f59e0b]" />}</div>
                          <div className="text-xs text-muted-foreground">@{u?.username}</div>
                        </div>
                      </div>
                      {isCaptain && m.user_id !== team.captain_id && (
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleRemoveMember(m.id, m.user_id); }}>
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* PAYMENT STATUS (read-only) */}
            {registration && (
              <Card className="p-6">
                <h3 className="font-['Orbitron',sans-serif] text-lg mb-2">Payment Status</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Entry fee: <span className="text-[#10b981] font-medium">${Number(tournament.entry_fee).toLocaleString()}</span>
                </p>
                {payment ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Status:</span>
                      <Badge
                        className={
                          payment.status === "approved"
                            ? "bg-[#10b981]/20 text-[#10b981]"
                            : payment.status === "rejected"
                            ? "bg-destructive/20 text-destructive"
                            : "bg-[#f59e0b]/20 text-[#f59e0b]"
                        }
                      >
                        {payment.status}
                      </Badge>
                    </div>
                    {payment.notes && <p className="text-xs text-muted-foreground">Note: {payment.notes}</p>}
                    <p className="text-xs text-muted-foreground">
                      Submitted at registration. Awaiting admin verification — payment cannot be changed.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No payment submitted yet.</p>
                )}
              </Card>
            )}


            <Card className="p-6">
              <Button
                disabled={!canEnter || !isFull}
                onClick={() => navigate(`/tournaments/${id}/match/pending`)}
                className="w-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0 h-11"
              >
                {!canEnter ? "Awaiting approval" : !isFull ? `Need ${tournament.team_size - members.length} more player(s)` : "Ready · Enter Match"}
              </Button>
            </Card>
          </div>

          {/* FRIENDS SIDEBAR */}
          <div>
            <Card className="p-6 sticky top-24">
              <div className="flex items-center gap-2 mb-4">
                <Mail className="h-5 w-5 text-[#00d4ff]" />
                <h3 className="font-['Orbitron',sans-serif] text-lg">Invite Friends</h3>
              </div>
              {!isCaptain && <p className="text-xs text-muted-foreground mb-2">Only the captain can invite.</p>}
              {friends.length === 0 ? (
                <p className="text-sm text-muted-foreground">No friends yet. Add some from the Friends page.</p>
              ) : (
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {friends.map(({ profile }) => {
                    const online = isOnline(profile.last_seen);
                    const inTeam = members.some((m) => m.user_id === profile.id);
                    return (
                      <div key={profile.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary cursor-pointer" onClick={() => setPopupId(profile.id)}>
                        <div className="relative">
                          <Avatar className="h-9 w-9">
                            {profile.avatar_url && <AvatarImage src={profile.avatar_url} />}
                            <AvatarFallback className="bg-gradient-to-br from-[#00d4ff] to-[#a855f7] text-white text-xs">
                              {profile.display_name.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background ${online ? "bg-[#10b981]" : "bg-muted-foreground"}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{profile.display_name}</div>
                          <div className="text-xs text-muted-foreground truncate">@{profile.username}</div>
                        </div>
                        {inTeam && <Badge variant="secondary" className="text-xs">in team</Badge>}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>

      <FriendProfilePopup
        userId={popupId}
        open={!!popupId}
        onOpenChange={(v) => !v && setPopupId(null)}
        inviteTeamId={team.id}
      />
    </div>
  );
}

function StepRow({ icon: Icon, label, status }: { icon: any; label: string; status: string }) {
  const variants: Record<string, { color: string; text: string; Icon?: any }> = {
    pending: { color: "text-[#f59e0b]", text: "Pending" },
    confirmed: { color: "text-[#10b981]", text: "Confirmed" },
    approved: { color: "text-[#10b981]", text: "Approved" },
    rejected: { color: "text-destructive", text: "Rejected" },
    none: { color: "text-muted-foreground", text: "Not submitted" },
    locked: { color: "text-muted-foreground", text: "Locked" },
  };
  const v = variants[status] ?? variants.locked;
  const Glyph = status === "confirmed" || status === "approved" ? CheckCircle : status === "rejected" ? AlertCircle : Clock;
  return (
    <div className="flex items-center gap-3">
      <Icon className="h-5 w-5 text-muted-foreground" />
      <div className="flex-1">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={`text-sm font-medium ${v.color} flex items-center gap-1`}>
          <Glyph className="h-4 w-4" /> {v.text}
        </div>
      </div>
    </div>
  );
}
