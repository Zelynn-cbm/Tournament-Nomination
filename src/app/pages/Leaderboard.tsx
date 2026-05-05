import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Trophy, Award } from "lucide-react";
import { Card } from "../components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";

type Row = {
  user_id: string;
  points: number;
  wins: number;
  losses: number;
  updated_at: string | null;
  username: string;
  display_name: string;
};

export function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      // Aggregate per user across all tournaments
      const { data: lb } = await supabase
        .from("leaderboard")
        .select("user_id, points, wins, losses, updated_at");
      const { data: users } = await supabase
        .from("users")
        .select("id, username, display_name");

      const userMap = new Map((users ?? []).map((u: any) => [u.id, u]));
      const agg = new Map<string, Row>();

      // Seed all users with 0 so everyone appears in leaderboard
      for (const u of users ?? []) {
        agg.set(u.id, {
          user_id: u.id,
          points: 0, wins: 0, losses: 0,
          updated_at: null,
          username: u.username,
          display_name: u.display_name,
        });
      }
      for (const r of lb ?? []) {
        const cur = agg.get(r.user_id);
        const u = userMap.get(r.user_id);
        if (!u) continue;
        if (cur) {
          cur.points += r.points ?? 0;
          cur.wins += r.wins ?? 0;
          cur.losses += r.losses ?? 0;
          if (!cur.updated_at || (r.updated_at && r.updated_at < cur.updated_at)) {
            cur.updated_at = r.updated_at;
          }
        }
      }

      const list = Array.from(agg.values()).sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        // Earlier reach to that score ranks higher → earlier updated_at first
        const at = a.updated_at ?? "9999";
        const bt = b.updated_at ?? "9999";
        return at.localeCompare(bt);
      });

      if (!cancelled) { setRows(list); setLoading(false); }
    };
    load();

    const ch = supabase
      .channel(`leaderboard-page-${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "leaderboard" }, () => load())
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, []);

  const myIndex = useMemo(() => rows.findIndex((r) => r.user_id === user?.id), [rows, user]);
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const top3 = rows.slice(0, 3);

  const rankColor = (i: number) =>
    i === 0 ? "text-[#ffd700]" : i === 1 ? "text-[#c0c0c0]" : i === 2 ? "text-[#cd7f32]" : "text-muted-foreground";

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-['Orbitron',sans-serif] text-4xl mb-2">Leaderboard</h1>
          <p className="text-muted-foreground">Top players ranked by points</p>
        </motion.div>

        {loading ? (
          <Card className="p-12 text-center text-muted-foreground">Loading...</Card>
        ) : rows.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">No players yet.</Card>
        ) : (
          <>
            {/* Podium */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              {[1, 0, 2].map((podiumIdx, displayIdx) => {
                const p = top3[podiumIdx];
                if (!p) return <div key={displayIdx} />;
                const isFirst = podiumIdx === 0;
                const colors = ["#c0c0c0", "#ffd700", "#cd7f32"];
                const c = colors[podiumIdx];
                return (
                  <motion.div key={p.user_id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: displayIdx * 0.1 }} className={isFirst ? "md:-mt-6" : ""}>
                    <Card className="p-6 text-center" style={{ borderColor: c, background: `linear-gradient(to bottom, ${c}1a, transparent)` }}>
                      {isFirst ? <Trophy className="h-16 w-16 mx-auto mb-4" style={{ color: c }} />
                        : <Award className="h-12 w-12 mx-auto mb-3" style={{ color: c }} />}
                      <div className="text-6xl font-['Orbitron',sans-serif] mb-2" style={{ color: c }}>{podiumIdx + 1}</div>
                      <h3 className="text-xl font-medium mb-1">{p.display_name}</h3>
                      <div className="text-2xl font-['Orbitron',sans-serif] text-[#00d4ff] mb-1">{p.points}</div>
                      <div className="text-xs text-muted-foreground">@{p.username}</div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {/* Table */}
            <Card className="border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    <TableHead className="w-16">Rank</TableHead>
                    <TableHead>Player</TableHead>
                    <TableHead className="text-center">Wins</TableHead>
                    <TableHead className="text-center">Losses</TableHead>
                    <TableHead className="text-center">Points</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r, i) => {
                    const isMe = user?.id === r.user_id;
                    return (
                      <TableRow key={r.user_id}
                        className={`border-border ${isMe ? "bg-[#00d4ff]/10 hover:bg-[#00d4ff]/15" : "hover:bg-secondary/50"}`}>
                        <TableCell>
                          <span className={`font-['Orbitron',sans-serif] text-lg ${rankColor(i)}`}>#{i + 1}</span>
                        </TableCell>
                        <TableCell className={isMe ? "font-medium text-[#00d4ff]" : "font-medium"}>
                          {r.display_name} {isMe && <span className="ml-2 text-xs">(You)</span>}
                          <div className="text-xs text-muted-foreground">@{r.username}</div>
                        </TableCell>
                        <TableCell className="text-center text-[#10b981]">{r.wins}</TableCell>
                        <TableCell className="text-center text-destructive">{r.losses}</TableCell>
                        <TableCell className="text-center">
                          <span className="font-['Orbitron',sans-serif] text-[#00d4ff]">{r.points}</span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>

            {user && (
              <div className="mt-6 text-center text-sm text-muted-foreground">
                {myRank ? <>Your Rank: <span className="text-[#00d4ff] font-['Orbitron',sans-serif] text-base">#{myRank}</span></>
                  : <>You're not in the leaderboard yet.</>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
