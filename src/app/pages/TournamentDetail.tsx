import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Trophy, Users, Calendar, Award, ArrowLeft, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";
import type { Database } from "@/integrations/supabase/types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Prize = Database["public"]["Tables"]["tournament_prizes"]["Row"];
type Team = Database["public"]["Tables"]["teams"]["Row"];
type Registration = Database["public"]["Tables"]["registrations"]["Row"];

export function TournamentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    if (!id) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function load() {
    setLoading(true);
    const [t, p, tm, rg] = await Promise.all([
      supabase.from("tournaments").select("*").eq("id", id!).maybeSingle(),
      supabase.from("tournament_prizes").select("*").eq("tournament_id", id!).order("rank"),
      supabase.from("teams").select("*").eq("tournament_id", id!),
      supabase.from("registrations").select("*").eq("tournament_id", id!),
    ]);
    setTournament(t.data as Tournament | null);
    setPrizes((p.data ?? []) as Prize[]);
    setTeams((tm.data ?? []) as Team[]);
    setRegistrations((rg.data ?? []) as Registration[]);
    setLoading(false);
  }

  if (loading) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Loading...</div>;
  }
  if (!tournament) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Tournament not found.</div>;
  }

  const myTeam = user ? teams.find((t) => t.captain_id === user.id) : null;
  const myReg = myTeam ? registrations.find((r) => r.team_id === myTeam.id) : null;
  const approvedTeamIds = new Set(registrations.filter((r) => r.status === "confirmed").map((r) => r.team_id));


  return (
    <div className="min-h-screen">
      {/* Hero */}
      <div className="relative h-72 md:h-96 overflow-hidden bg-gradient-to-br from-[#00d4ff]/20 to-[#a855f7]/20">
        {tournament.banner_url && <img src={tournament.banner_url} alt={tournament.name} className="w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        <div className="absolute inset-0 flex items-end">
          <div className="container mx-auto px-4 pb-8">
            <Button variant="ghost" onClick={() => navigate("/tournaments")} className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            <Badge className="mb-2">{tournament.status}</Badge>
            <h1 className="font-['Orbitron',sans-serif] text-3xl md:text-5xl max-w-3xl">{tournament.name}</h1>
            <div className="flex flex-wrap gap-6 text-muted-foreground mt-3">
              <span className="flex items-center gap-2"><Trophy className="h-5 w-5 text-[#10b981]" /><span className="text-[#10b981]">${Number(tournament.prize_pool).toLocaleString()}</span></span>
              <span className="flex items-center gap-2"><Users className="h-5 w-5" /> {tournament.team_size}v{tournament.team_size} · max {tournament.max_teams} teams</span>
              {tournament.start_date && <span className="flex items-center gap-2"><Calendar className="h-5 w-5" /> {new Date(tournament.start_date).toLocaleString()}</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Tabs defaultValue="overview">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="prizes">Prizes</TabsTrigger>
                <TabsTrigger value="teams">Teams ({approvedTeamIds.size})</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-6">
                <Card className="p-6 space-y-4">
                  <h2 className="text-xl font-['Orbitron',sans-serif]">About</h2>
                  <p className="text-muted-foreground whitespace-pre-line">{tournament.description || "No description."}</p>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <Info label="Game" value={tournament.game} />
                    <Info label="Format" value={tournament.format.replace("_", " ")} />
                    <Info label="Entry Fee" value={`$${Number(tournament.entry_fee).toLocaleString()}`} />
                    <Info label="Reg. Deadline" value={tournament.registration_deadline ? new Date(tournament.registration_deadline).toLocaleDateString() : "—"} />
                  </div>
                </Card>
              </TabsContent>

              <TabsContent value="prizes" className="mt-6">
                <Card className="p-6">
                  <h2 className="text-xl font-['Orbitron',sans-serif] mb-4">Prize Distribution</h2>
                  {prizes.length === 0 ? (
                    <p className="text-muted-foreground">No prize breakdown set.</p>
                  ) : (
                    <div className="space-y-3">
                      {prizes.map((p) => (
                        <div key={p.id} className="flex items-center justify-between p-4 bg-secondary rounded-lg">
                          <span className="flex items-center gap-3"><Award className="h-5 w-5 text-[#10b981]" /> Rank #{p.rank} {p.description && `· ${p.description}`}</span>
                          <span className="text-[#10b981] font-['Orbitron',sans-serif]">${Number(p.amount).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </TabsContent>

              <TabsContent value="teams" className="mt-6">
                <Card className="p-6">
                  <h2 className="text-xl font-['Orbitron',sans-serif] mb-4">Registered Teams</h2>
                  {teams.length === 0 ? (
                    <p className="text-muted-foreground">No teams yet. Be the first!</p>
                  ) : (
                    <div className="space-y-2">
                      {teams.map((t) => {
                        const reg = registrations.find((r) => r.team_id === t.id);
                        return (
                          <div key={t.id} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <div>
                              <div className="font-medium">{t.name} {t.tag && <span className="text-muted-foreground">[{t.tag}]</span>}</div>
                            </div>
                            <Badge variant={reg?.status === "confirmed" ? "default" : "secondary"}>{reg?.status ?? "—"}</Badge>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div>
            <Card className="p-6 sticky top-24 space-y-4">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Prize Pool</div>
                <div className="text-3xl font-['Orbitron',sans-serif] text-[#10b981]">${Number(tournament.prize_pool).toLocaleString()}</div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Teams</span>
                  <span>{teams.length}/{tournament.max_teams}</span>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] rounded-full" style={{ width: `${(teams.length / tournament.max_teams) * 100}%` }} />
                </div>
              </div>

              {(() => {
                const approvedAndPending = registrations.filter((r) => r.status === "pending" || r.status === "confirmed").length;
                const isFull = approvedAndPending >= tournament.max_teams;
                if (!user) {
                  return <Button onClick={() => navigate("/login")} className="w-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">Login to Register</Button>;
                }
                if (myTeam) {
                  return (
                    <>
                      <div className="p-3 bg-secondary rounded-lg text-sm">
                        <div className="text-muted-foreground">Your team</div>
                        <div className="font-medium">{myTeam.name}</div>
                        <div className="text-xs mt-1">Registration: <Badge variant="secondary">{myReg?.status ?? "—"}</Badge></div>
                      </div>
                      <Button onClick={() => navigate(`/tournaments/${tournament.id}/lobby`)} className="w-full">Go to Lobby</Button>
                    </>
                  );
                }
                if (isFull) {
                  return <Button disabled className="w-full">Tournament is full</Button>;
                }
                return (
                  <Button onClick={() => navigate(`/tournaments/${tournament.id}/register`)} className="w-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">
                    <UserPlus className="mr-2 h-4 w-4" /> Register Now
                  </Button>
                );
              })()}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-secondary rounded-lg p-4">
      <div className="text-sm text-muted-foreground mb-1">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}
