import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, Upload, Trophy, CheckCircle, Radio, AlertTriangle, Frown } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";

type MatchRow = {
  id: string;
  tournament_id: string;
  round: number;
  match_number: number;
  team_a_id: string | null;
  team_b_id: string | null;
  score_a: number | null;
  score_b: number | null;
  winner_team_id: string | null;
  status: string;
  scheduled_at: string | null;
  best_of: number | null;
  team_a_name?: string;
  team_b_name?: string;
};

function formatCountdown(ms: number) {
  if (ms <= 0) return "00:00:00";
  const s = Math.floor(ms / 1000);
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

const STATUS_BADGE: Record<string, { color: string; text: string }> = {
  waiting: { color: "bg-[#64748b]/20 text-[#94a3b8]", text: "Waiting" },
  scheduled: { color: "bg-[#f59e0b]/20 text-[#f59e0b]", text: "Scheduled" },
  ongoing: { color: "bg-[#10b981]/20 text-[#10b981]", text: "Ongoing" },
  pending_verification: { color: "bg-[#f59e0b]/20 text-[#f59e0b]", text: "Pending Verification" },
  completed: { color: "bg-[#a855f7]/20 text-[#a855f7]", text: "Finished" },
  finished: { color: "bg-[#a855f7]/20 text-[#a855f7]", text: "Finished" },
  disputed: { color: "bg-[#ef4444]/20 text-[#ef4444]", text: "Disputed" },
};

export function Match() {
  const { id, matchId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [match, setMatch] = useState<MatchRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [myTeamId, setMyTeamId] = useState<string | null>(null);
  const [games, setGames] = useState<{ a: number; b: number }[]>([{ a: 0, b: 0 }]);
  const [proof, setProof] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [now, setNow] = useState(Date.now());
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    if (!matchId) return;
    setLoading(true);

    let resolvedId = matchId;

    if (matchId === "pending" && id && user) {
      const { data: tm } = await supabase
        .from("team_members").select("team_id").eq("user_id", user.id);
      const myTeamIds = (tm ?? []).map((x: any) => x.team_id);
      if (myTeamIds.length) {
        const { data: nextM } = await supabase
          .from("matches")
          .select("id")
          .eq("tournament_id", id)
          .in("status", ["scheduled", "ongoing", "waiting", "pending_verification"])
          .or(`team_a_id.in.(${myTeamIds.join(",")}),team_b_id.in.(${myTeamIds.join(",")})`)
          .order("round").order("match_number")
          .limit(1).maybeSingle();
        if (nextM?.id) resolvedId = nextM.id;
      }
    }

    if (resolvedId === "pending") { setLoading(false); setMatch(null); return; }

    const { data, error } = await supabase
      .from("matches")
      .select("id,tournament_id,round,match_number,team_a_id,team_b_id,score_a,score_b,winner_team_id,status,scheduled_at,best_of")
      .eq("id", resolvedId).maybeSingle();
    if (error || !data) { setLoading(false); setMatch(null); return; }

    const teamIds = [data.team_a_id, data.team_b_id].filter(Boolean) as string[];
    const { data: teams } = teamIds.length
      ? await supabase.from("teams").select("id,name").in("id", teamIds)
      : { data: [] as any[] };
    const tm = new Map((teams ?? []).map((t: any) => [t.id, t.name]));

    const m: MatchRow = {
      ...(data as any),
      team_a_name: data.team_a_id ? tm.get(data.team_a_id) ?? "TBD" : "TBD",
      team_b_name: data.team_b_id ? tm.get(data.team_b_id) ?? "TBD" : "TBD",
    };
    setMatch(m);

    const bo = Math.max(1, m.best_of ?? 1);
    setGames(Array.from({ length: bo }, () => ({ a: 0, b: 0 })));

    if (user && teamIds.length) {
      const { data: tm2 } = await supabase
        .from("team_members").select("team_id")
        .eq("user_id", user.id).in("team_id", teamIds);
      const mine = tm2?.[0]?.team_id ?? null;
      setMyTeamId(mine);

      if (mine) {
        const { data: existing } = await supabase
          .from("match_results").select("id")
          .eq("match_id", m.id).eq("team_id", mine).limit(1);
        setAlreadySubmitted(!!existing?.length);
      }
    }
    setLoading(false);
  }, [matchId, id, user]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!matchId) return;
    const ch = supabase
      .channel(`match-${matchId}-${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches", filter: `id=eq.${matchId}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [matchId, load]);

  // Auto: scheduled/waiting -> ongoing when start time arrives
  useEffect(() => {
    if (!match) return;
    if (!["scheduled", "waiting"].includes(match.status)) return;
    if (!match.scheduled_at) return;
    if (!match.team_a_id || !match.team_b_id) return;
    const start = new Date(match.scheduled_at).getTime();
    if (now >= start) {
      supabase.from("matches").update({ status: "ongoing" }).eq("id", match.id).then(() => {});
    }
  }, [match, now]);

  const teamsReady = !!(match?.team_a_id && match?.team_b_id);

  const startMatch = async () => {
    if (!match) return;
    if (!teamsReady) { toast.error("Both teams must be set before starting"); return; }
    const { error } = await supabase.from("matches").update({ status: "ongoing" }).eq("id", match.id);
    if (error) toast.error(error.message); else toast.success("Match started");
  };

  const uploadProof = async (): Promise<string | null> => {
    if (!proof || !user) return null;
    const ext = proof.name.split(".").pop();
    const path = `${user.id}/${match!.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("match-proofs").upload(path, proof);
    if (error) { toast.error(error.message); return null; }
    const { data } = supabase.storage.from("match-proofs").getPublicUrl(path);
    return data.publicUrl;
  };

  const submitResult = async () => {
    if (!match || !user || !myTeamId) { toast.error("You're not in this match"); return; }
    if (alreadySubmitted) { toast.error("You already submitted a result"); return; }
    if (!teamsReady) { toast.error("Match has no opponent yet"); return; }

    const winsA = games.filter((g) => g.a > g.b).length;
    const winsB = games.filter((g) => g.b > g.a).length;
    if (winsA === winsB) { toast.error("Result cannot be a tie"); return; }

    setSubmitting(true);
    const proof_url = proof ? await uploadProof() : null;
    if (proof && !proof_url) { setSubmitting(false); return; }

    const myScore = myTeamId === match.team_a_id ? winsA : winsB;

    const { error: rErr } = await supabase.from("match_results").insert({
      match_id: match.id,
      team_id: myTeamId,
      submitted_by: user.id,
      claimed_score_a: winsA,
      claimed_score_b: winsB,
      score: myScore,
      proof_url,
      proof_image: proof_url,
      notes: notes || null,
    });
    if (rErr) { toast.error(rErr.message); setSubmitting(false); return; }

    // Move match to pending_verification — ALWAYS wait for admin approval.
    await supabase.from("matches")
      .update({ status: "pending_verification", score_a: winsA, score_b: winsB })
      .eq("id", match.id);

    toast.success("Result submitted. Waiting for admin verification.");
    setSubmitting(false);
    setProof(null);
    setNotes("");
    load();
  };

  const submitReport = async () => {
    if (!user || !match) return;
    if (!reportReason.trim()) { toast.error("Enter a reason"); return; }
    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id, match_id: match.id, reason: reportReason.trim(),
    });
    if (error) toast.error(error.message);
    else { toast.success("Report submitted"); setReportReason(""); }
  };

  if (loading) return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Loading match...</div>;
  if (!match) {
    return (
      <div className="container mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-muted-foreground">Match not generated yet. Please wait for the admin to generate the bracket.</p>
        <Button variant="outline" onClick={() => navigate(`/tournaments/${id}/lobby`)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Lobby
        </Button>
      </div>
    );
  }

  const badge = STATUS_BADGE[match.status] ?? STATUS_BADGE.scheduled;
  const isFinished = match.status === "completed" || match.status === "finished";
  const isPendingVerify = match.status === "pending_verification";
  const startTs = match.scheduled_at ? new Date(match.scheduled_at).getTime() : null;
  const msUntil = startTs ? startTs - now : 0;
  const isLive = teamsReady && (!startTs || msUntil <= 0);

  const userWon = isFinished && myTeamId && match.winner_team_id === myTeamId;
  const userLost = isFinished && myTeamId && match.winner_team_id && match.winner_team_id !== myTeamId;

  return (
    <div className="min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-4xl">
        <Button variant="ghost" onClick={() => navigate(`/tournaments/${id}/lobby`)} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Lobby
        </Button>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          {!isFinished && startTs && teamsReady && (
            <Card className="p-4 mb-4 flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {isLive ? "Status" : "Match starts in"}
              </div>
              <div className={`font-['Orbitron',sans-serif] text-xl ${isLive ? "text-[#10b981]" : "text-[#00d4ff]"}`}>
                {isLive ? "Match is LIVE" : formatCountdown(msUntil)}
              </div>
            </Card>
          )}

          <Card className="p-6 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <h1 className="font-['Orbitron',sans-serif] text-2xl md:text-3xl">
                    {match.team_a_name} <span className="text-muted-foreground">vs</span> {match.team_b_name}
                  </h1>
                  <Badge className={`${badge.color} border-0`}>{badge.text}</Badge>
                  <Badge variant="outline">Best of {match.best_of ?? 1}</Badge>
                </div>
                <div className="text-sm text-muted-foreground">Round {match.round} · Match #{match.match_number}</div>
              </div>
              {(match.status === "scheduled" || match.status === "waiting") && myTeamId && (
                <Button
                  onClick={startMatch}
                  disabled={!teamsReady}
                  className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0 disabled:opacity-50"
                  title={!teamsReady ? "Waiting for both teams" : ""}
                >
                  <Radio className="mr-2 h-4 w-4" /> Start Match
                </Button>
              )}
            </div>
          </Card>

          {/* Win/Lose banner */}
          {isFinished && myTeamId && (
            <Card className={`p-6 mb-6 text-center ${userWon ? "bg-[#10b981]/10" : "bg-[#ef4444]/10"}`}>
              {userWon ? (
                <>
                  <Trophy className="h-10 w-10 mx-auto text-[#10b981] mb-2" />
                  <h2 className="font-['Orbitron',sans-serif] text-2xl text-[#10b981]">You Win 🎉</h2>
                </>
              ) : userLost ? (
                <>
                  <Frown className="h-10 w-10 mx-auto text-[#ef4444] mb-2" />
                  <h2 className="font-['Orbitron',sans-serif] text-2xl text-[#ef4444]">You Lose</h2>
                  <p className="text-sm text-muted-foreground mt-1">Better luck next time!</p>
                </>
              ) : null}
              <p className="text-sm mt-2">Final: {match.score_a ?? 0} - {match.score_b ?? 0}</p>
            </Card>
          )}

          <Card className="p-6 mb-6">
            <h2 className="font-['Orbitron',sans-serif] text-xl mb-4">Submit Result</h2>
            {!myTeamId ? (
              <p className="text-sm text-muted-foreground">You are not a participant in this match.</p>
            ) : isFinished ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 rounded bg-[#10b981]/20 text-[#10b981] text-sm">
                  <CheckCircle className="h-4 w-4" />
                  Final score: {match.score_a} - {match.score_b}
                </div>
                <Button onClick={() => navigate(`/tournaments/${id}/bracket`)} className="w-full bg-gradient-to-r from-[#10b981] to-[#00d4ff] text-white border-0">
                  <Trophy className="mr-2 h-4 w-4" /> View Bracket
                </Button>
              </div>
            ) : !teamsReady ? (
              <p className="text-sm text-muted-foreground">Waiting for the opposing team to be set.</p>
            ) : alreadySubmitted || isPendingVerify ? (
              <div className="p-3 rounded bg-[#f59e0b]/10 text-[#f59e0b] text-sm">
                Result submitted. Waiting for admin verification.
              </div>
            ) : (
              <div className="space-y-4">
                {games.map((g, i) => (
                  <div key={i} className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Game {i + 1} · {match.team_a_name}</Label>
                      <Input type="number" min={0} value={g.a}
                        onChange={(e) => setGames(games.map((x, idx) => idx === i ? { ...x, a: parseInt(e.target.value) || 0 } : x))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Game {i + 1} · {match.team_b_name}</Label>
                      <Input type="number" min={0} value={g.b}
                        onChange={(e) => setGames(games.map((x, idx) => idx === i ? { ...x, b: parseInt(e.target.value) || 0 } : x))} />
                    </div>
                  </div>
                ))}
                <div className="space-y-2">
                  <Label>Proof Screenshot</Label>
                  <Input type="file" accept="image/*" onChange={(e) => setProof(e.target.files?.[0] ?? null)} />
                </div>
                <div className="space-y-2">
                  <Label>Notes (optional)</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
                </div>
                <Button onClick={submitResult} disabled={submitting}
                  className="w-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">
                  <Upload className="mr-2 h-4 w-4" />
                  {submitting ? "Submitting..." : "Submit Result"}
                </Button>
                <p className="text-xs text-muted-foreground">
                  One submission is enough. Admin will verify your proof and finalize the winner.
                </p>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-['Orbitron',sans-serif] text-lg mb-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#f59e0b]" /> Report an Issue
            </h2>
            <div className="space-y-2">
              <Textarea value={reportReason} onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe the problem..." maxLength={500} />
              <Button variant="outline" onClick={submitReport}>Submit Report</Button>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
