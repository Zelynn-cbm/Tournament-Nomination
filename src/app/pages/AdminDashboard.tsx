import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Plus, Edit, Trash2, Check, X, Trophy, FileText, Bell, Home, Calendar,
  CreditCard, AlertCircle, BarChart3, Image as ImageIcon, RefreshCw, LogOut,
  Eye, DollarSign, Users, Shield,
} from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "../components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Tournament = {
  id: string;
  name: string;
  description: string | null;
  game: string;
  banner_url: string | null;
  format: string;
  team_size: number;
  max_teams: number;
  entry_fee: number;
  prize_pool: number;
  status: string;
  start_date: string | null;
  registration_deadline: string | null;
};

type Prize = { id: string; tournament_id: string; rank: number; amount: number; description: string | null };
type Registration = {
  id: string; tournament_id: string; team_id: string; status: string; created_at: string | null;
  team?: { name: string; tag: string | null; captain_id: string } | null;
  tournament?: { name: string } | null;
};
type Payment = {
  id: string; registration_id: string; user_id: string; amount: number;
  proof_url: string | null; status: string; created_at: string | null;
  user?: { username: string; display_name: string } | null;
  reg?: { team_id: string; tournament_id: string } | null;
  team?: { name: string } | null;
  tournament?: { name: string } | null;
};
type Match = {
  id: string; tournament_id: string; round: number; match_number: number;
  team_a_id: string | null; team_b_id: string | null;
  score_a: number | null; score_b: number | null;
  winner_team_id: string | null; status: string;
  best_of: number | null;
  team_a?: { name: string } | null; team_b?: { name: string } | null;
  tournament?: { name: string } | null;
};
type MatchResultRow = {
  id: string; match_id: string; team_id: string; submitted_by: string;
  claimed_score_a: number | null; claimed_score_b: number | null;
  score: number | null; proof_url: string | null; proof_image: string | null;
  notes: string | null; created_at: string | null;
  team?: { name: string } | null;
  submitter?: { username: string; display_name: string } | null;
};
type Report = {
  id: string; reporter_id: string; match_id: string | null;
  reason: string; evidence_url: string | null; status: string; created_at: string | null;
  reporter?: { username: string; display_name: string } | null;
};
type LB = { id: string; tournament_id: string | null; user_id: string; points: number; wins: number; losses: number; rank: number | null; user?: { username: string; display_name: string } | null };

const emptyForm = {
  name: "", description: "", game: "", banner_url: "",
  format: "single_elimination", team_size: 1, max_teams: 16,
  entry_fee: 0, prize_pool: 0, status: "draft" as string,
  start_date: "", registration_deadline: "",
};

export function AdminDashboard() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const [section, setSection] = useState<
    "dashboard" | "tournaments" | "registrations" | "payments" | "matches" | "reports" | "leaderboard"
  >("dashboard");

  // Stats
  const [stats, setStats] = useState({ tournaments: 0, teams: 0, players: 0, matches: 0, reports: 0 });

  // Tournaments
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [editing, setEditing] = useState<Tournament | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [savingT, setSavingT] = useState(false);

  // Prizes
  const [prizesOpenFor, setPrizesOpenFor] = useState<Tournament | null>(null);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [newPrize, setNewPrize] = useState({ rank: 1, amount: 0, description: "" });

  // Registrations / Payments / Matches / Reports / LB
  const [regs, setRegs] = useState<Registration[]>([]);
  const [pays, setPays] = useState<Payment[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [lb, setLb] = useState<LB[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // ---------------- Loaders ----------------
  const loadStats = useCallback(async () => {
    const [tCount, teamCount, userCount, mCount, rCount] = await Promise.all([
      supabase.from("tournaments").select("*", { count: "exact", head: true }),
      supabase.from("teams").select("*", { count: "exact", head: true }),
      supabase.from("users").select("*", { count: "exact", head: true }),
      supabase.from("matches").select("*", { count: "exact", head: true }),
      supabase.from("reports").select("*", { count: "exact", head: true }),
    ]);
    setStats({
      tournaments: tCount.count ?? 0,
      teams: teamCount.count ?? 0,
      players: userCount.count ?? 0,
      matches: mCount.count ?? 0,
      reports: rCount.count ?? 0,
    });
  }, []);

  const loadTournaments = useCallback(async () => {
    const { data, error } = await supabase.from("tournaments").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message); else setTournaments((data as Tournament[]) ?? []);
  }, []);

  const loadRegs = useCallback(async () => {
    const { data: r } = await supabase.from("registrations").select("*").order("created_at", { ascending: false });
    const teamIds = Array.from(new Set((r ?? []).map((x: any) => x.team_id)));
    const tourIds = Array.from(new Set((r ?? []).map((x: any) => x.tournament_id)));
    const [{ data: teams }, { data: tours }] = await Promise.all([
      teamIds.length ? supabase.from("teams").select("id,name,tag,captain_id").in("id", teamIds) : Promise.resolve({ data: [] as any[] }),
      tourIds.length ? supabase.from("tournaments").select("id,name").in("id", tourIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const tm = new Map((teams ?? []).map((t: any) => [t.id, t]));
    const trm = new Map((tours ?? []).map((t: any) => [t.id, t]));
    setRegs(((r ?? []) as any[]).map((x) => ({ ...x, team: tm.get(x.team_id) ?? null, tournament: trm.get(x.tournament_id) ?? null })));
  }, []);

  const loadPays = useCallback(async () => {
    const { data: p } = await supabase.from("payments").select("*").order("created_at", { ascending: false });
    const regIds = Array.from(new Set((p ?? []).map((x: any) => x.registration_id)));
    const userIds = Array.from(new Set((p ?? []).map((x: any) => x.user_id)));
    const [{ data: rs }, { data: us }] = await Promise.all([
      regIds.length ? supabase.from("registrations").select("id,team_id,tournament_id").in("id", regIds) : Promise.resolve({ data: [] as any[] }),
      userIds.length ? supabase.from("users").select("id,username,display_name").in("id", userIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const teamIds = Array.from(new Set((rs ?? []).map((r: any) => r.team_id)));
    const tourIds = Array.from(new Set((rs ?? []).map((r: any) => r.tournament_id)));
    const [{ data: teams }, { data: tours }] = await Promise.all([
      teamIds.length ? supabase.from("teams").select("id,name").in("id", teamIds) : Promise.resolve({ data: [] as any[] }),
      tourIds.length ? supabase.from("tournaments").select("id,name").in("id", tourIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const tm = new Map((teams ?? []).map((t: any) => [t.id, t]));
    const trm = new Map((tours ?? []).map((t: any) => [t.id, t]));
    const rmap = new Map((rs ?? []).map((r: any) => [r.id, r]));
    const um = new Map((us ?? []).map((u: any) => [u.id, u]));
    setPays(((p ?? []) as any[]).map((x) => {
      const reg = rmap.get(x.registration_id);
      return {
        ...x,
        user: um.get(x.user_id) ?? null,
        reg: reg ?? null,
        team: reg ? tm.get(reg.team_id) ?? null : null,
        tournament: reg ? trm.get(reg.tournament_id) ?? null : null,
      };
    }));
  }, []);

  const loadMatches = useCallback(async () => {
    const { data: m } = await supabase.from("matches").select("*").order("round").order("match_number");
    const teamIds = Array.from(new Set((m ?? []).flatMap((x: any) => [x.team_a_id, x.team_b_id]).filter(Boolean)));
    const tourIds = Array.from(new Set((m ?? []).map((x: any) => x.tournament_id)));
    const [{ data: teams }, { data: tours }] = await Promise.all([
      teamIds.length ? supabase.from("teams").select("id,name").in("id", teamIds) : Promise.resolve({ data: [] as any[] }),
      tourIds.length ? supabase.from("tournaments").select("id,name").in("id", tourIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const tm = new Map((teams ?? []).map((t: any) => [t.id, t]));
    const trm = new Map((tours ?? []).map((t: any) => [t.id, t]));
    setMatches(((m ?? []) as any[]).map((x) => ({
      ...x,
      team_a: x.team_a_id ? tm.get(x.team_a_id) ?? null : null,
      team_b: x.team_b_id ? tm.get(x.team_b_id) ?? null : null,
      tournament: trm.get(x.tournament_id) ?? null,
    })));
  }, []);

  const loadReports = useCallback(async () => {
    const { data: r } = await supabase.from("reports").select("*").order("created_at", { ascending: false });
    const userIds = Array.from(new Set((r ?? []).map((x: any) => x.reporter_id)));
    const { data: us } = userIds.length
      ? await supabase.from("users").select("id,username,display_name").in("id", userIds)
      : { data: [] as any[] };
    const um = new Map((us ?? []).map((u: any) => [u.id, u]));
    setReports(((r ?? []) as any[]).map((x) => ({ ...x, reporter: um.get(x.reporter_id) ?? null })));
  }, []);

  const loadLB = useCallback(async () => {
    const { data } = await supabase.from("leaderboard").select("*").order("points", { ascending: false });
    const userIds = Array.from(new Set((data ?? []).map((x: any) => x.user_id)));
    const { data: us } = userIds.length
      ? await supabase.from("users").select("id,username,display_name").in("id", userIds)
      : { data: [] as any[] };
    const um = new Map((us ?? []).map((u: any) => [u.id, u]));
    setLb(((data ?? []) as any[]).map((x) => ({ ...x, user: um.get(x.user_id) ?? null })));
  }, []);

  useEffect(() => {
    loadStats();
    loadTournaments();
  }, [loadStats, loadTournaments]);

  useEffect(() => {
    if (section === "registrations") loadRegs();
    if (section === "payments") loadPays();
    if (section === "matches") { loadMatches(); loadTournaments(); }
    if (section === "reports") loadReports();
    if (section === "leaderboard") loadLB();
  }, [section, loadRegs, loadPays, loadMatches, loadReports, loadLB, loadTournaments]);

  // Realtime
  useEffect(() => {
    const ch = supabase
      .channel("admin-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, () => { loadPays(); loadStats(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "reports" }, () => { loadReports(); loadStats(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, () => { loadMatches(); loadStats(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "registrations" }, () => { loadRegs(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [loadPays, loadReports, loadMatches, loadRegs, loadStats]);

  // ---------------- Tournament CRUD ----------------
  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm });
    setBannerFile(null);
    setIsFormOpen(true);
  };
  const openEdit = (t: Tournament) => {
    setEditing(t);
    setForm({
      name: t.name, description: t.description ?? "", game: t.game,
      banner_url: t.banner_url ?? "", format: t.format,
      team_size: t.team_size, max_teams: t.max_teams,
      entry_fee: Number(t.entry_fee), prize_pool: Number(t.prize_pool),
      status: t.status,
      start_date: t.start_date ? t.start_date.slice(0, 16) : "",
      registration_deadline: t.registration_deadline ? t.registration_deadline.slice(0, 16) : "",
    });
    setBannerFile(null);
    setIsFormOpen(true);
  };

  const uploadBanner = async (): Promise<string | null> => {
    if (!bannerFile || !user) return form.banner_url || null;
    const ext = bannerFile.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("tournament-banners").upload(path, bannerFile, { upsert: true });
    if (error) { toast.error(error.message); return null; }
    const { data } = supabase.storage.from("tournament-banners").getPublicUrl(path);
    return data.publicUrl;
  };

  const saveTournament = async () => {
    if (!form.name || !form.game) { toast.error("Name and game are required"); return; }
    setSavingT(true);
    const banner_url = bannerFile ? await uploadBanner() : (form.banner_url || null);
    const payload: any = {
      name: form.name, description: form.description || null, game: form.game,
      banner_url, format: form.format, team_size: Number(form.team_size),
      max_teams: Number(form.max_teams), entry_fee: Number(form.entry_fee),
      prize_pool: Number(form.prize_pool), status: form.status,
      start_date: form.start_date ? new Date(form.start_date).toISOString() : null,
      registration_deadline: form.registration_deadline ? new Date(form.registration_deadline).toISOString() : null,
    };
    if (editing) {
      const { error } = await supabase.from("tournaments").update(payload).eq("id", editing.id);
      if (error) toast.error(error.message); else toast.success("Tournament updated");
    } else {
      payload.created_by = user?.id;
      const { error } = await supabase.from("tournaments").insert(payload);
      if (error) toast.error(error.message); else toast.success("Tournament created");
    }
    setSavingT(false);
    setIsFormOpen(false);
    loadTournaments();
    loadStats();
  };

  const deleteTournament = async (id: string) => {
    if (!confirm("Delete this tournament? This cannot be undone.")) return;
    const { error } = await supabase.from("tournaments").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); loadTournaments(); loadStats(); }
  };

  // ---------------- Prizes ----------------
  const openPrizes = async (t: Tournament) => {
    setPrizesOpenFor(t);
    const { data } = await supabase.from("tournament_prizes").select("*").eq("tournament_id", t.id).order("rank");
    setPrizes((data as Prize[]) ?? []);
    setNewPrize({ rank: ((data?.length ?? 0) + 1) || 1, amount: 0, description: "" });
  };
  const addPrize = async () => {
    if (!prizesOpenFor) return;
    const { error } = await supabase.from("tournament_prizes").insert({
      tournament_id: prizesOpenFor.id,
      rank: Number(newPrize.rank),
      amount: Number(newPrize.amount),
      description: newPrize.description || null,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Prize added");
    openPrizes(prizesOpenFor);
  };
  const removePrize = async (id: string) => {
    const { error } = await supabase.from("tournament_prizes").delete().eq("id", id);
    if (error) toast.error(error.message); else if (prizesOpenFor) openPrizes(prizesOpenFor);
  };

  // ---------------- Registrations ----------------
  const reviewRegistration = async (id: string, status: "confirmed" | "rejected" | "pending") => {
    const { error } = await supabase.from("registrations").update({ status }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success(`Registration ${status}`); loadRegs(); }
  };
  const deleteRegistration = async (id: string) => {
    if (!confirm("Permanently delete this registration AND its payments? This cannot be undone.")) return;
    await supabase.from("payments").delete().eq("registration_id", id);
    const { error } = await supabase.from("registrations").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Registration deleted"); loadRegs(); loadPays(); loadStats(); }
  };

  // ---------------- Payments ----------------
  const reviewPayment = async (p: Payment, status: "approved" | "rejected" | "pending") => {
    const { error } = await supabase.from("payments")
      .update({ status, reviewed_at: new Date().toISOString(), reviewed_by: user?.id })
      .eq("id", p.id);
    if (error) { toast.error(error.message); return; }
    const newRegStatus = status === "approved" ? "confirmed" : status === "rejected" ? "rejected" : "pending";
    await supabase.from("registrations").update({ status: newRegStatus }).eq("id", p.registration_id);
    toast.success(`Payment ${status}`);
    loadPays(); loadRegs();
  };
  const deletePayment = async (id: string) => {
    if (!confirm("Permanently delete this payment record? This cannot be undone.")) return;
    const { error } = await supabase.from("payments").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Payment deleted"); loadPays(); loadStats(); }
  };

  // ---------------- Matches ----------------
  const [editMatch, setEditMatch] = useState<Match | null>(null);
  const [matchResults, setMatchResults] = useState<MatchResultRow[]>([]);
  const [matchForm, setMatchForm] = useState({ score_a: 0, score_b: 0, winner_team_id: "", status: "scheduled", best_of: 1 });
  const openMatchEdit = async (m: Match) => {
    setEditMatch(m);
    setMatchForm({
      score_a: m.score_a ?? 0, score_b: m.score_b ?? 0,
      winner_team_id: m.winner_team_id ?? "", status: m.status ?? "scheduled",
      best_of: m.best_of ?? 1,
    });
    const { data: rs } = await supabase.from("match_results").select("*").eq("match_id", m.id).order("created_at");
    const teamIds = Array.from(new Set((rs ?? []).map((r: any) => r.team_id)));
    const userIds = Array.from(new Set((rs ?? []).map((r: any) => r.submitted_by)));
    const [{ data: teams }, { data: us }] = await Promise.all([
      teamIds.length ? supabase.from("teams").select("id,name").in("id", teamIds) : Promise.resolve({ data: [] as any[] }),
      userIds.length ? supabase.from("users").select("id,username,display_name").in("id", userIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const tm = new Map((teams ?? []).map((t: any) => [t.id, t]));
    const um = new Map((us ?? []).map((u: any) => [u.id, u]));
    setMatchResults(((rs ?? []) as any[]).map((r) => ({ ...r, team: tm.get(r.team_id) ?? null, submitter: um.get(r.submitted_by) ?? null })));
  };
  const saveMatch = async () => {
    if (!editMatch) return;
    const finalize = !!matchForm.winner_team_id && (matchForm.status === "completed" || matchForm.status === "finished");
    const { error } = await supabase.from("matches").update({
      score_a: Number(matchForm.score_a),
      score_b: Number(matchForm.score_b),
      winner_team_id: matchForm.winner_team_id || null,
      status: matchForm.status as any,
      best_of: Number(matchForm.best_of) || 1,
    }).eq("id", editMatch.id);
    if (error) { toast.error(error.message); return; }
    if (finalize) {
      const { error: rpcErr } = await supabase.rpc("advance_match", { _match_id: editMatch.id });
      if (rpcErr) toast.error(rpcErr.message);
    }
    toast.success("Match updated");
    setEditMatch(null);
    loadMatches();
  };
  const rejectResults = async () => {
    if (!editMatch) return;
    if (!confirm("Reject all submitted results and reopen this match?")) return;
    await supabase.from("match_results").delete().eq("match_id", editMatch.id);
    await supabase.from("matches").update({ status: "ongoing", score_a: null, score_b: null, winner_team_id: null }).eq("id", editMatch.id);
    toast.success("Results rejected");
    setEditMatch(null);
    loadMatches();
  };

  // ---------------- Reports ----------------
  const setReportStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("reports").update({ status }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success(`Report ${status}`); loadReports(); }
  };

  // ---------------- Leaderboard ----------------
  const resetLeaderboard = async () => {
    if (!confirm("Reset all leaderboard entries to zero?")) return;
    const { error } = await supabase.from("leaderboard")
      .update({ points: 0, wins: 0, losses: 0, rank: null })
      .not("id", "is", null);
    if (error) toast.error(error.message); else { toast.success("Leaderboard reset"); loadLB(); }
  };

  // ---------------- Generate / Clear Matches ----------------
  const [genTid, setGenTid] = useState<string>("");
  const generateMatches = async () => {
    if (!genTid) { toast.error("Pick a tournament first"); return; }
    const { data, error } = await supabase.rpc("generate_matches", { _tournament_id: genTid });
    if (error) toast.error(error.message);
    else { toast.success(`Generated ${data ?? 0} match(es)`); loadMatches(); loadStats(); }
  };
  const clearMatches = async () => {
    if (!genTid) { toast.error("Pick a tournament first"); return; }
    if (!confirm("Delete all matches for this tournament?")) return;
    const { error } = await supabase.from("matches").delete().eq("tournament_id", genTid);
    if (error) toast.error(error.message); else { toast.success("Matches cleared"); loadMatches(); loadStats(); }
  };

  const pendingPays = useMemo(() => pays.filter((p) => p.status === "pending").length, [pays]);
  const pendingRegs = useMemo(() => regs.filter((r) => r.status === "pending").length, [regs]);
  const pendingReports = useMemo(() => reports.filter((r) => r.status === "open").length, [reports]);
  const pendingVerifyMatches = useMemo(() => matches.filter((m) => m.status === "pending_verification").length, [matches]);

  const menu = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "tournaments", label: "Tournaments", icon: Trophy },
    { id: "registrations", label: "Registrations", icon: FileText, badge: pendingRegs },
    { id: "payments", label: "Payments", icon: CreditCard, badge: pendingPays },
    { id: "matches", label: "Matches", icon: Calendar, badge: pendingVerifyMatches },
    { id: "reports", label: "Reports", icon: AlertCircle, badge: pendingReports },
    { id: "leaderboard", label: "Leaderboard", icon: BarChart3 },
  ] as const;

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <aside className="w-64 border-r border-border bg-card/50 flex flex-col">
        <div className="p-4 border-b border-border flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#00d4ff]" />
          <span className="font-['Orbitron',sans-serif]">Admin</span>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {menu.map((m) => {
            const Icon = m.icon;
            const active = section === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setSection(m.id as any)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors ${
                  active ? "bg-[#00d4ff]/10 text-[#00d4ff]" : "hover:bg-secondary text-muted-foreground"
                }`}
              >
                <span className="flex items-center gap-2"><Icon className="h-4 w-4" />{m.label}</span>
                {"badge" in m && m.badge ? (
                  <Badge className="bg-[#f59e0b] text-black">{m.badge}</Badge>
                ) : null}
              </button>
            );
          })}
        </nav>
        <div className="p-2 border-t border-border space-y-1">
          <Button variant="ghost" className="w-full justify-start" onClick={() => navigate("/")}>
            <Home className="h-4 w-4 mr-2" /> Back to site
          </Button>
          <Button variant="ghost" className="w-full justify-start" onClick={async () => { await signOut(); navigate("/login"); }}>
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </Button>
        </div>
      </aside>

      <main className="flex-1 p-6 overflow-x-auto">
        {/* DASHBOARD */}
        {section === "dashboard" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="font-['Orbitron',sans-serif] text-3xl mb-1">Dashboard</h1>
            <p className="text-muted-foreground text-sm mb-6">Live overview of your tournaments</p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: "Tournaments", value: stats.tournaments, icon: Trophy, color: "#00d4ff" },
                { label: "Teams", value: stats.teams, icon: Users, color: "#a855f7" },
                { label: "Players", value: stats.players, icon: Users, color: "#10b981" },
                { label: "Matches", value: stats.matches, icon: Calendar, color: "#f59e0b" },
                { label: "Reports", value: stats.reports, icon: AlertCircle, color: "#ef4444" },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <Card key={s.label} className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-muted-foreground">{s.label}</span>
                      <Icon className="h-4 w-4" style={{ color: s.color }} />
                    </div>
                    <div className="text-3xl font-['Orbitron',sans-serif]" style={{ color: s.color }}>{s.value}</div>
                  </Card>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* TOURNAMENTS */}
        {section === "tournaments" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="font-['Orbitron',sans-serif] text-2xl">Tournaments</h1>
                <p className="text-muted-foreground text-sm">Create, edit, and manage tournaments</p>
              </div>
              <Button onClick={openCreate} className="bg-[#00d4ff] hover:bg-[#00d4ff]/90 text-black">
                <Plus className="h-4 w-4 mr-1" /> New
              </Button>
            </div>
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead><TableHead>Game</TableHead>
                    <TableHead>Format</TableHead><TableHead>Teams</TableHead>
                    <TableHead>Prize</TableHead><TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tournaments.length === 0 && (
                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No tournaments yet</TableCell></TableRow>
                  )}
                  {tournaments.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.name}</TableCell>
                      <TableCell>{t.game}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{t.format}</TableCell>
                      <TableCell>{t.team_size}v{t.team_size} · {t.max_teams} max</TableCell>
                      <TableCell className="text-[#10b981]">${Number(t.prize_pool).toLocaleString()}</TableCell>
                      <TableCell><Badge variant="outline">{t.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => openPrizes(t)}>
                            <DollarSign className="h-3 w-3 mr-1" />Prizes
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openEdit(t)}>
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => deleteTournament(t.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* REGISTRATIONS */}
        {section === "registrations" && (
          <div>
            <h1 className="font-['Orbitron',sans-serif] text-2xl mb-4">Registrations</h1>
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Team</TableHead><TableHead>Tournament</TableHead>
                    <TableHead>Status</TableHead><TableHead>Submitted</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {regs.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No registrations</TableCell></TableRow>}
                  {regs.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.team?.name ?? "—"}{r.team?.tag ? ` [${r.team.tag}]` : ""}</TableCell>
                      <TableCell>{r.tournament?.name ?? "—"}</TableCell>
                      <TableCell><Badge variant="outline">{r.status}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.created_at ? new Date(r.created_at).toLocaleString() : ""}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" className="bg-[#10b981] hover:bg-[#10b981]/90 text-white" onClick={() => reviewRegistration(r.id, "confirmed")}>
                            <Check className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => reviewRegistration(r.id, "rejected")}>
                            <X className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => reviewRegistration(r.id, "pending")}>
                            Reset
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => deleteRegistration(r.id)} title="Delete permanently">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* PAYMENTS */}
        {section === "payments" && (
          <div>
            <h1 className="font-['Orbitron',sans-serif] text-2xl mb-4">Payments</h1>
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Team</TableHead><TableHead>Tournament</TableHead>
                    <TableHead>User</TableHead><TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pays.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No payments</TableCell></TableRow>}
                  {pays.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{p.team?.name ?? "—"}</TableCell>
                      <TableCell>{p.tournament?.name ?? "—"}</TableCell>
                      <TableCell>@{p.user?.username ?? "—"}</TableCell>
                      <TableCell className="text-[#10b981]">${Number(p.amount).toLocaleString()}</TableCell>
                      <TableCell><Badge variant="outline">{p.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {p.proof_url && (
                            <Button size="sm" variant="outline" onClick={() => setPreviewUrl(p.proof_url)}>
                              <Eye className="h-3 w-3" />
                            </Button>
                          )}
                          <Button size="sm" className="bg-[#10b981] hover:bg-[#10b981]/90 text-white" onClick={() => reviewPayment(p, "approved")}>
                            <Check className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => reviewPayment(p, "rejected")}>
                            <X className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => reviewPayment(p, "pending")}>Reset</Button>
                          <Button size="sm" variant="destructive" onClick={() => deletePayment(p.id)} title="Delete permanently">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* MATCHES */}
        {section === "matches" && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h1 className="font-['Orbitron',sans-serif] text-2xl">Matches</h1>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={genTid}
                  onChange={(e) => setGenTid(e.target.value)}
                  className="h-9 rounded-md border border-border bg-background px-2 text-sm"
                >
                  <option value="">Select tournament…</option>
                  {tournaments.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <Button size="sm" className="bg-[#00d4ff] hover:bg-[#00d4ff]/90 text-black" onClick={generateMatches}>
                  <Plus className="h-4 w-4 mr-1" /> Generate Matches
                </Button>
                <Button size="sm" variant="destructive" onClick={clearMatches}>
                  <Trash2 className="h-4 w-4 mr-1" /> Clear
                </Button>
              </div>
            </div>
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tournament</TableHead><TableHead>Round</TableHead>
                    <TableHead>Match</TableHead><TableHead>Score</TableHead>
                    <TableHead>Winner</TableHead><TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matches.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No matches</TableCell></TableRow>}
                  {matches.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>{m.tournament?.name ?? "—"}</TableCell>
                      <TableCell>R{m.round}</TableCell>
                      <TableCell>{m.team_a?.name ?? "TBD"} vs {m.team_b?.name ?? "TBD"}</TableCell>
                      <TableCell>{m.score_a ?? 0} - {m.score_b ?? 0}</TableCell>
                      <TableCell className="text-[#10b981]">
                        {m.winner_team_id === m.team_a_id ? m.team_a?.name : m.winner_team_id === m.team_b_id ? m.team_b?.name : "—"}
                      </TableCell>
                      <TableCell><Badge variant="outline">{m.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => openMatchEdit(m)}>
                          <Edit className="h-3 w-3 mr-1" />Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* REPORTS */}
        {section === "reports" && (
          <div>
            <h1 className="font-['Orbitron',sans-serif] text-2xl mb-4">Reports</h1>
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reporter</TableHead><TableHead>Reason</TableHead>
                    <TableHead>Evidence</TableHead><TableHead>Status</TableHead>
                    <TableHead>Created</TableHead><TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No reports</TableCell></TableRow>}
                  {reports.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>@{r.reporter?.username ?? "—"}</TableCell>
                      <TableCell className="max-w-md">{r.reason}</TableCell>
                      <TableCell>
                        {r.evidence_url ? (
                          <Button size="sm" variant="outline" onClick={() => setPreviewUrl(r.evidence_url)}>
                            <Eye className="h-3 w-3" />
                          </Button>
                        ) : "—"}
                      </TableCell>
                      <TableCell><Badge variant="outline">{r.status}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.created_at ? new Date(r.created_at).toLocaleString() : ""}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" className="bg-[#10b981] hover:bg-[#10b981]/90 text-white" onClick={() => setReportStatus(r.id, "approved")}>
                            <Check className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setReportStatus(r.id, "rejected")}>
                            <X className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setReportStatus(r.id, "open")}>Reset</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* LEADERBOARD */}
        {section === "leaderboard" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h1 className="font-['Orbitron',sans-serif] text-2xl">Leaderboard</h1>
              <Button variant="outline" onClick={resetLeaderboard}>
                <RefreshCw className="h-4 w-4 mr-1" /> Reset
              </Button>
            </div>
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead><TableHead>User</TableHead>
                    <TableHead>Points</TableHead><TableHead>W</TableHead><TableHead>L</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lb.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No entries</TableCell></TableRow>}
                  {lb.map((x, i) => (
                    <TableRow key={x.id}>
                      <TableCell>{x.rank ?? i + 1}</TableCell>
                      <TableCell>{x.user?.display_name ?? "—"} <span className="text-xs text-muted-foreground">@{x.user?.username}</span></TableCell>
                      <TableCell className="text-[#00d4ff]">{x.points}</TableCell>
                      <TableCell className="text-[#10b981]">{x.wins}</TableCell>
                      <TableCell className="text-[#ef4444]">{x.losses}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}
      </main>

      {/* Tournament Form */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Tournament" : "Create Tournament"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <Label>Game</Label>
              <Input value={form.game} onChange={(e) => setForm({ ...form, game: e.target.value })} />
            </div>
            <div>
              <Label>Format</Label>
              <Input value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })} placeholder="single_elimination" />
            </div>
            <div>
              <Label>Team Size</Label>
              <Input type="number" value={form.team_size} onChange={(e) => setForm({ ...form, team_size: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Max Teams</Label>
              <Input type="number" value={form.max_teams} onChange={(e) => setForm({ ...form, max_teams: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Entry Fee</Label>
              <Input type="number" value={form.entry_fee} onChange={(e) => setForm({ ...form, entry_fee: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Prize Pool</Label>
              <Input type="number" value={form.prize_pool} onChange={(e) => setForm({ ...form, prize_pool: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Start Date</Label>
              <Input type="datetime-local" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div>
              <Label>Registration Deadline</Label>
              <Input type="datetime-local" value={form.registration_deadline} onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })} />
            </div>
            <div>
              <Label>Status</Label>
              <select className="w-full bg-background border border-border rounded-md h-10 px-2"
                value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {["draft", "open", "ongoing", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <Label>Banner Image</Label>
              <Input type="file" accept="image/*" onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)} />
              {(bannerFile || form.banner_url) && (
                <div className="mt-2 h-32 rounded-md overflow-hidden border border-border">
                  <img
                    src={bannerFile ? URL.createObjectURL(bannerFile) : form.banner_url}
                    alt="banner preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
            <Button disabled={savingT} onClick={saveTournament} className="bg-[#00d4ff] hover:bg-[#00d4ff]/90 text-black">
              {savingT ? "Saving..." : editing ? "Save" : "Create"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Prizes */}
      <Dialog open={!!prizesOpenFor} onOpenChange={(v) => !v && setPrizesOpenFor(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Prize Distribution · {prizesOpenFor?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {prizes.map((p) => (
              <div key={p.id} className="flex items-center justify-between border border-border rounded-md px-3 py-2">
                <div>
                  <div className="font-medium">Rank #{p.rank}</div>
                  <div className="text-xs text-muted-foreground">{p.description ?? ""}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#10b981]">${Number(p.amount).toLocaleString()}</span>
                  <Button size="sm" variant="destructive" onClick={() => removePrize(p.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </div>
            ))}
            {prizes.length === 0 && <div className="text-sm text-muted-foreground">No prizes yet</div>}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            <div>
              <Label>Rank</Label>
              <Input type="number" value={newPrize.rank} onChange={(e) => setNewPrize({ ...newPrize, rank: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Amount</Label>
              <Input type="number" value={newPrize.amount} onChange={(e) => setNewPrize({ ...newPrize, amount: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={newPrize.description} onChange={(e) => setNewPrize({ ...newPrize, description: e.target.value })} />
            </div>
          </div>
          <Button onClick={addPrize} className="mt-3 w-full bg-[#00d4ff] hover:bg-[#00d4ff]/90 text-black">
            <Plus className="h-4 w-4 mr-1" /> Add Prize
          </Button>
        </DialogContent>
      </Dialog>

      {/* Match edit */}
      <Dialog open={!!editMatch} onOpenChange={(v) => !v && setEditMatch(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Verify / Edit Match</DialogTitle>
          </DialogHeader>
          {editMatch && (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                {editMatch.team_a?.name ?? "TBD"} vs {editMatch.team_b?.name ?? "TBD"} · Best of {editMatch.best_of ?? 1}
              </div>

              <div>
                <Label className="mb-2 block">Submitted Results ({matchResults.length})</Label>
                {matchResults.length === 0 ? (
                  <div className="text-xs text-muted-foreground border border-dashed border-border rounded-md p-3">
                    No submissions yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {matchResults.map((r) => {
                      const img = r.proof_image || r.proof_url;
                      return (
                        <div key={r.id} className="border border-border rounded-md p-3 flex items-start gap-3">
                          {img && (
                            <button onClick={() => setPreviewUrl(img)} className="shrink-0">
                              <img src={img} alt="proof" className="h-16 w-16 object-cover rounded border border-border" />
                            </button>
                          )}
                          <div className="flex-1 text-sm">
                            <div className="font-medium">{r.team?.name ?? "—"}</div>
                            <div className="text-muted-foreground text-xs">
                              by @{r.submitter?.username ?? "—"} · {r.created_at ? new Date(r.created_at).toLocaleString() : ""}
                            </div>
                            <div className="mt-1">
                              Score: <span className="text-[#00d4ff]">{r.claimed_score_a ?? r.score ?? 0} - {r.claimed_score_b ?? 0}</span>
                            </div>
                            {r.notes && <div className="text-xs text-muted-foreground mt-1">{r.notes}</div>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label>Score A</Label>
                  <Input type="number" value={matchForm.score_a} onChange={(e) => setMatchForm({ ...matchForm, score_a: Number(e.target.value) })} />
                </div>
                <div>
                  <Label>Score B</Label>
                  <Input type="number" value={matchForm.score_b} onChange={(e) => setMatchForm({ ...matchForm, score_b: Number(e.target.value) })} />
                </div>
                <div>
                  <Label>Best Of</Label>
                  <Input type="number" min={1} value={matchForm.best_of} onChange={(e) => setMatchForm({ ...matchForm, best_of: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <Label>Winner</Label>
                <select className="w-full bg-background border border-border rounded-md h-10 px-2"
                  value={matchForm.winner_team_id}
                  onChange={(e) => setMatchForm({ ...matchForm, winner_team_id: e.target.value })}>
                  <option value="">— None —</option>
                  {editMatch.team_a_id && <option value={editMatch.team_a_id}>{editMatch.team_a?.name ?? "Team A"}</option>}
                  {editMatch.team_b_id && <option value={editMatch.team_b_id}>{editMatch.team_b?.name ?? "Team B"}</option>}
                </select>
              </div>
              <div>
                <Label>Status</Label>
                <select className="w-full bg-background border border-border rounded-md h-10 px-2"
                  value={matchForm.status}
                  onChange={(e) => setMatchForm({ ...matchForm, status: e.target.value })}>
                  {["waiting", "scheduled", "ongoing", "pending_verification", "completed", "finished", "disputed"].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={() => setEditMatch(null)}>Cancel</Button>
                {matchResults.length > 0 && (
                  <Button variant="destructive" onClick={rejectResults}>
                    <X className="h-4 w-4 mr-1" /> Reject Results
                  </Button>
                )}
                <Button onClick={saveMatch} className="bg-[#10b981] hover:bg-[#10b981]/90 text-white">
                  <Check className="h-4 w-4 mr-1" /> Approve / Save
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Pick a winner and set status to <b>completed</b> to finalize and advance the bracket.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Image preview */}
      <Dialog open={!!previewUrl} onOpenChange={(v) => !v && setPreviewUrl(null)}>
        <DialogContent className="max-w-3xl">
          {previewUrl && <img src={previewUrl} alt="preview" className="w-full h-auto rounded" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
