import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Trophy, Users, Zap, Star, Crown } from "lucide-react";
import { Button } from "../components/ui/button";
import { TournamentCard } from "../components/TournamentCard";
import { Card } from "../components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";

type TournamentRow = {
  id: string; name: string; game: string; banner_url: string | null;
  prize_pool: number; status: string; max_teams: number; start_date: string | null;
};

type TopPlayer = { user_id: string; display_name: string; username: string; points: number };

const STATUS_MAP: Record<string, "open" | "ongoing" | "upcoming" | "finished"> = {
  draft: "upcoming",
  registration_open: "open",
  registration_closed: "upcoming",
  ongoing: "ongoing",
  completed: "finished",
  cancelled: "finished",
};

export function Home() {
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState<TournamentRow[]>([]);
  const [topPlayers, setTopPlayers] = useState<TopPlayer[]>([]);
  const [counts, setCounts] = useState({ tournaments: 0, players: 0, teams: 0, prize: 0 });

  useEffect(() => {
    const load = async () => {
      const [{ data: tours }, { count: tcount }, { count: pcount }, { count: teamCount }, { data: prizeAgg }] = await Promise.all([
        supabase.from("tournaments")
          .select("id,name,game,banner_url,prize_pool,status,max_teams,start_date")
          .order("created_at", { ascending: false })
          .limit(6),
        supabase.from("tournaments").select("*", { count: "exact", head: true }),
        supabase.from("users").select("*", { count: "exact", head: true }),
        supabase.from("teams").select("*", { count: "exact", head: true }),
        supabase.from("tournaments").select("prize_pool"),
      ]);
      setTournaments((tours as TournamentRow[]) ?? []);
      const total = (prizeAgg ?? []).reduce((s: number, r: any) => s + Number(r.prize_pool ?? 0), 0);
      setCounts({
        tournaments: tcount ?? 0,
        players: pcount ?? 0,
        teams: teamCount ?? 0,
        prize: total,
      });

      const { data: lb } = await supabase
        .from("leaderboard")
        .select("user_id, points")
        .order("points", { ascending: false })
        .limit(50);
      const map = new Map<string, number>();
      for (const r of lb ?? []) map.set(r.user_id, (map.get(r.user_id) ?? 0) + (r.points ?? 0));
      const top = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
      if (top.length) {
        const { data: us } = await supabase.from("users").select("id, display_name, username").in("id", top.map(t => t[0]));
        const um = new Map((us ?? []).map((u: any) => [u.id, u]));
        setTopPlayers(top.map(([uid, points]) => ({
          user_id: uid,
          display_name: um.get(uid)?.display_name ?? "Player",
          username: um.get(uid)?.username ?? "—",
          points,
        })));
      } else {
        setTopPlayers([]);
      }
    };
    load();
  }, []);

  const stats = [
    { icon: Trophy, label: "Tournaments", value: counts.tournaments.toString(), color: "#00d4ff" },
    { icon: Users, label: "Players", value: counts.players.toLocaleString(), color: "#a855f7" },
    { icon: Star, label: "Teams", value: counts.teams.toLocaleString(), color: "#10b981" },
    { icon: Trophy, label: "Total Prize Pool", value: `$${counts.prize.toLocaleString()}`, color: "#ec4899" },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#00d4ff]/10 via-background to-[#a855f7]/10" />
        <div className="container mx-auto px-4 py-20 md:py-32 relative">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto text-center space-y-8">
            <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-[#00d4ff]/10 border border-[#00d4ff]/30 backdrop-blur-sm">
              <Zap className="h-4 w-4 text-[#00d4ff]" />
              <span className="text-sm text-[#00d4ff]">Next Generation Tournament Platform</span>
            </div>
            <h1 className="font-['Orbitron',sans-serif] text-4xl md:text-6xl lg:text-7xl">
              <span className="bg-gradient-to-r from-[#00d4ff] via-[#a855f7] to-[#ec4899] bg-clip-text text-transparent">
                Nomination
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
              Compete in the biggest esports tournaments. Join thousands of players and become a legend.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/tournaments">
                <Button size="lg" className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0 px-8 h-12">
                  <Trophy className="mr-2 h-5 w-5" /> Browse Tournaments
                </Button>
              </Link>
              {!user && (
                <Link to="/register">
                  <Button size="lg" variant="outline" className="border-[#00d4ff]/50 hover:bg-[#00d4ff]/10 hover:text-[#00d4ff] px-8 h-12">
                    Register Now
                  </Button>
                </Link>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-border bg-card/50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}>
                  <Card className="p-6 text-center">
                    <Icon className="h-8 w-8 mx-auto mb-3" style={{ color: s.color }} />
                    <div className="text-2xl md:text-3xl font-['Orbitron',sans-serif] mb-1" style={{ color: s.color }}>{s.value}</div>
                    <div className="text-sm text-muted-foreground">{s.label}</div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Tournaments */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-['Orbitron',sans-serif] text-3xl mb-2">Latest Tournaments</h2>
              <p className="text-muted-foreground">Live from the database</p>
            </div>
            <Link to="/tournaments">
              <Button variant="ghost" className="text-[#00d4ff]">View All →</Button>
            </Link>
          </div>

          {tournaments.length === 0 ? (
            <Card className="p-12 text-center text-muted-foreground">No tournaments yet.</Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tournaments.map((t, i) => (
                <motion.div key={t.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}>
                  <TournamentCard
                    id={t.id}
                    name={t.name}
                    game={t.game}
                    prize={`$${Number(t.prize_pool).toLocaleString()}`}
                    status={STATUS_MAP[t.status] ?? "upcoming"}
                    participants={0}
                    maxParticipants={t.max_teams}
                    date={t.start_date ? new Date(t.start_date).toLocaleDateString() : "TBD"}
                    image={t.banner_url ?? "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800"}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Top Players */}
      <section className="py-16 border-t border-border bg-card/30">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-['Orbitron',sans-serif] text-3xl mb-2">Top Players</h2>
              <p className="text-muted-foreground">Ranked by points</p>
            </div>
            <Link to="/leaderboard">
              <Button variant="ghost" className="text-[#00d4ff]">Full Leaderboard →</Button>
            </Link>
          </div>
          {topPlayers.length === 0 ? (
            <Card className="p-12 text-center text-muted-foreground">No ranked players yet.</Card>
          ) : (
            <div className="grid gap-3">
              {topPlayers.map((p, i) => (
                <Card key={p.user_id} className="p-4 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-['Orbitron',sans-serif] ${
                    i === 0 ? "bg-[#ffd700]/20 text-[#ffd700]" :
                    i === 1 ? "bg-[#c0c0c0]/20 text-[#c0c0c0]" :
                    i === 2 ? "bg-[#cd7f32]/20 text-[#cd7f32]" : "bg-secondary text-muted-foreground"
                  }`}>
                    {i === 0 ? <Crown className="h-5 w-5" /> : `#${i + 1}`}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{p.display_name}</div>
                    <div className="text-xs text-muted-foreground">@{p.username}</div>
                  </div>
                  <div className="font-['Orbitron',sans-serif] text-[#00d4ff]">{p.points} pts</div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
