import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "motion/react";
import { Trophy, Crown } from "lucide-react";
import { Card } from "../components/ui/card";
import { supabase } from "@/integrations/supabase/client";

type Match = {
  id: string;
  round: number;
  match_number: number;
  team_a_id: string | null;
  team_b_id: string | null;
  winner_team_id: string | null;
  team_a_name?: string;
  team_b_name?: string;
};

export function Bracket() {
  const { id } = useParams();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const { data: m } = await supabase
        .from("matches")
        .select("id,round,match_number,team_a_id,team_b_id,winner_team_id")
        .eq("tournament_id", id)
        .order("round").order("match_number");
      const teamIds = Array.from(new Set((m ?? []).flatMap((x: any) => [x.team_a_id, x.team_b_id]).filter(Boolean)));
      const { data: teams } = teamIds.length
        ? await supabase.from("teams").select("id,name").in("id", teamIds)
        : { data: [] as any[] };
      const tm = new Map((teams ?? []).map((t: any) => [t.id, t.name]));
      if (!cancelled) {
        setMatches(((m ?? []) as any[]).map((x) => ({
          ...x,
          team_a_name: x.team_a_id ? tm.get(x.team_a_id) ?? "TBD" : "TBD",
          team_b_name: x.team_b_id ? tm.get(x.team_b_id) ?? "TBD" : "TBD",
        })));
        setLoading(false);
      }
    };
    load();
    const ch = supabase
      .channel(`bracket-${id}-${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches", filter: `tournament_id=eq.${id}` }, () => load())
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [id]);

  const rounds = Array.from(new Set(matches.map(m => m.round))).sort((a, b) => a - b);
  const champion = matches.length
    ? (() => {
        const lastRound = Math.max(...matches.map(m => m.round));
        const final = matches.find(m => m.round === lastRound && m.winner_team_id);
        if (!final) return null;
        return final.winner_team_id === final.team_a_id ? final.team_a_name : final.team_b_name;
      })()
    : null;

  const renderMatch = (match: Match) => {
    const winnerA = match.winner_team_id && match.winner_team_id === match.team_a_id;
    const winnerB = match.winner_team_id && match.winner_team_id === match.team_b_id;
    return (
      <motion.div key={match.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <Card className="p-4 min-w-[200px] border-border">
          <div className="space-y-2">
            <div className={`flex items-center justify-between p-2 rounded ${winnerA ? "bg-[#10b981]/20 border border-[#10b981]/50" : "bg-secondary"}`}>
              <span className="text-sm truncate">{match.team_a_name}</span>
              {winnerA && <Crown className="h-4 w-4 text-[#10b981]" />}
            </div>
            <div className="text-xs text-center text-muted-foreground">VS</div>
            <div className={`flex items-center justify-between p-2 rounded ${winnerB ? "bg-[#10b981]/20 border border-[#10b981]/50" : "bg-secondary"}`}>
              <span className="text-sm truncate">{match.team_b_name}</span>
              {winnerB && <Crown className="h-4 w-4 text-[#10b981]" />}
            </div>
          </div>
        </Card>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-['Orbitron',sans-serif] text-4xl mb-2">Tournament Bracket</h1>
          <p className="text-muted-foreground">Single elimination · live updates</p>
        </motion.div>

        {loading ? (
          <Card className="p-12 text-center text-muted-foreground">Loading...</Card>
        ) : matches.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">No bracket generated yet for this tournament.</Card>
        ) : (
          <div className="overflow-x-auto pb-8">
            <div className="min-w-max flex gap-8 p-8 bg-card border border-border rounded-lg items-center">
              {rounds.map((r) => (
                <div key={r} className="space-y-4">
                  <h3 className="text-center font-['Orbitron',sans-serif] text-lg mb-6 text-[#00d4ff]">
                    Round {r}
                  </h3>
                  <div className="space-y-12">
                    {matches.filter(m => m.round === r).map(renderMatch)}
                  </div>
                </div>
              ))}
              <Card className="p-8 border-[#10b981] bg-[#10b981]/10 min-w-[200px]">
                <Trophy className="h-12 w-12 text-[#10b981] mx-auto mb-4" />
                <h3 className="text-center font-['Orbitron',sans-serif] text-xl mb-2">Champion</h3>
                <p className="text-center text-2xl font-['Orbitron',sans-serif] text-[#10b981]">{champion ?? "TBD"}</p>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
