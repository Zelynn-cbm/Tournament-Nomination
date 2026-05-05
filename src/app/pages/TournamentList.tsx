import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Trophy, Users, Calendar } from "lucide-react";
import { motion } from "motion/react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];

const STATUS_COLOR: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  open: "bg-[#10b981]/20 text-[#10b981]",
  ongoing: "bg-[#00d4ff]/20 text-[#00d4ff]",
  finished: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/20 text-destructive",
};

export function TournamentList() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("tournaments")
        .select("*")
        .order("created_at", { ascending: false });
      setTournaments((data ?? []) as Tournament[]);
      setLoading(false);
    })();
  }, []);

  const filtered = tournaments.filter(
    (t) =>
      t.name.toLowerCase().includes(q.toLowerCase()) ||
      t.game.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-['Orbitron',sans-serif] text-4xl mb-2">All Tournaments</h1>
          <p className="text-muted-foreground">Find a tournament to join</p>
        </motion.div>

        <div className="relative mb-8 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Search tournaments..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-10"
          />
        </div>

        {loading ? (
          <div className="text-center py-20 text-muted-foreground">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🎮</div>
            <h3 className="text-xl font-medium mb-2">No tournaments yet</h3>
            <p className="text-muted-foreground">Check back soon or ask an admin to create one.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((t) => (
              <Link key={t.id} to={`/tournaments/${t.id}`}>
                <Card className="overflow-hidden hover:border-[#00d4ff]/50 transition-colors h-full">
                  <div className="aspect-video bg-gradient-to-br from-[#00d4ff]/20 to-[#a855f7]/20 relative">
                    {t.banner_url && <img src={t.banner_url} alt={t.name} className="w-full h-full object-cover" />}
                    <Badge className={`absolute top-3 right-3 ${STATUS_COLOR[t.status] ?? ""}`}>{t.status}</Badge>
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="text-xs text-muted-foreground">{t.game}</div>
                    <h3 className="font-['Orbitron',sans-serif] text-lg line-clamp-2">{t.name}</h3>
                    <div className="flex items-center justify-between text-sm pt-2">
                      <span className="flex items-center gap-1 text-[#10b981]">
                        <Trophy className="h-4 w-4" /> ${Number(t.prize_pool).toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Users className="h-4 w-4" /> {t.team_size}v{t.team_size}
                      </span>
                    </div>
                    {t.start_date && (
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> {new Date(t.start_date).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
