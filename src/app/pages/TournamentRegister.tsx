import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Users, User, Hash, Upload, CreditCard, ArrowLeft, Phone, Copy, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";
import type { Database } from "@/integrations/supabase/types";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];

const PAYMENT_METHODS = [
  { id: "dana", name: "DANA", number: "082112607358", holder: "Nomination" },
  { id: "shopeepay", name: "ShopeePay", number: "082112607358", holder: "Nomination" },
  { id: "seabank", name: "SeaBank", number: "9012 4642 0253", holder: "Nomination" },
];

export function TournamentRegister() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teamCount, setTeamCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [captainNick, setCaptainNick] = useState("");
  const [captainGameId, setCaptainGameId] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [proof, setProof] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [agree, setAgree] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const [{ data: t }, { count }] = await Promise.all([
        supabase.from("tournaments").select("*").eq("id", id).maybeSingle(),
        supabase.from("registrations").select("*", { count: "exact", head: true }).eq("tournament_id", id).in("status", ["pending", "confirmed"]),
      ]);
      setTournament(t as Tournament | null);
      setTeamCount(count ?? 0);
      setLoading(false);
    })();
  }, [id]);

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [authLoading, user, navigate]);

  if (loading || authLoading) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Loading...</div>;
  }
  if (!tournament) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Tournament not found.</div>;
  }

  const isFull = teamCount >= tournament.max_teams;
  const isOpen = tournament.status === "open" || tournament.status === "draft";

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast.error("Max 5MB"); return; }
    setProof(f);
    const r = new FileReader();
    r.onloadend = () => setPreviewUrl(r.result as string);
    r.readAsDataURL(f);
  };

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (isFull) { toast.error("Tournament is full"); return; }
    if (!isOpen) { toast.error("Registration is closed"); return; }
    if (!teamName.trim() || !captainNick.trim() || !captainGameId.trim() || !whatsapp.trim() || !paymentMethod) {
      toast.error("All fields are required");
      return;
    }
    if (!proof) { toast.error("Payment proof is required"); return; }
    if (!agree) { toast.error("Please accept tournament rules"); return; }

    setSubmitting(true);
    let createdTeamId: string | null = null;
    let createdRegId: string | null = null;
    let uploadedPath: string | null = null;

    try {
      // 0. Verify session is fresh (avoids "Failed to fetch" from expired tokens)
      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr) throw new Error(`Session error: ${sessionErr.message}`);
      if (!sessionData.session) throw new Error("Your session expired. Please log in again.");

      // 1. Upload payment proof FIRST (so we don't create DB rows for a failed upload)
      const rawExt = (proof.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const ext = rawExt || "jpg";
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      if (!path || path.startsWith("/")) throw new Error("Invalid file path");

      let upErr: any = null;
      try {
        const res = await supabase.storage
          .from("payment-proofs")
          .upload(path, proof, {
            upsert: false,
            contentType: proof.type || `image/${ext}`,
          });
        upErr = res.error;
      } catch (netErr: any) {
        // Native fetch failure (network / CORS / offline)
        throw new Error(
          `Network error while uploading: ${netErr?.message || "Failed to fetch"}. Please check your connection and try again.`
        );
      }
      if (upErr) {
        const detail = (upErr as any).message || (upErr as any).error || JSON.stringify(upErr);
        throw new Error(`Upload failed: ${detail}`);
      }
      uploadedPath = path;

      // 2. Create team
      const { data: team, error: tErr } = await supabase.from("teams").insert({
        name: teamName.trim(),
        tag: teamTag.trim() || null,
        tournament_id: tournament.id,
        captain_id: user.id,
      }).select().single();
      if (tErr || !team) throw new Error(tErr?.message ?? "Failed to create team");
      createdTeamId = team.id;

      // 3. Add captain as member
      const { error: tmErr } = await supabase.from("team_members")
        .insert({ team_id: team.id, user_id: user.id, role: "captain" });
      if (tmErr) throw new Error(tmErr.message);

      // 4. Create registration (capacity enforced by trigger)
      const { data: reg, error: rErr } = await supabase.from("registrations")
        .insert({ team_id: team.id, tournament_id: tournament.id, status: "pending" })
        .select().single();
      if (rErr || !reg) throw new Error(rErr?.message ?? "Failed to register");
      createdRegId = reg.id;

      // 5. Insert payment linked to registration
      const method = PAYMENT_METHODS.find(m => m.id === paymentMethod);
      const { data: signed } = await supabase.storage
        .from("payment-proofs")
        .createSignedUrl(path, 60 * 60 * 24 * 365);

      const { error: pErr } = await supabase.from("payments").insert({
        registration_id: reg.id,
        user_id: user.id,
        amount: tournament.entry_fee,
        proof_url: signed?.signedUrl ?? path,
        status: "pending",
        notes: `Method: ${method?.name} | Captain: ${captainNick} (${captainGameId}) | WA: ${whatsapp}`,
      });
      if (pErr) throw new Error(`Payment record failed: ${pErr.message}`);

      toast.success("Registration submitted. Waiting for admin approval.");
      navigate(`/tournaments/${tournament.id}/lobby`);
    } catch (err: any) {
      // Rollback in reverse order
      if (createdRegId) await supabase.from("registrations").delete().eq("id", createdRegId);
      if (createdTeamId) {
        await supabase.from("team_members").delete().eq("team_id", createdTeamId);
        await supabase.from("teams").delete().eq("id", createdTeamId);
      }
      if (uploadedPath) await supabase.storage.from("payment-proofs").remove([uploadedPath]);

      const msg = err?.message ?? "Submission failed";
      toast.error(msg.includes("Tournament is full") ? "Tournament is full" : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <Button variant="ghost" onClick={() => navigate(`/tournaments/${id}`)} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          <h1 className="font-['Orbitron',sans-serif] text-3xl md:text-4xl mb-2">Register Tournament</h1>
          <p className="text-muted-foreground">
            {tournament.name} · Entry Fee: <span className="text-[#10b981] font-medium">${Number(tournament.entry_fee).toLocaleString()}</span>
          </p>
          <div className="mt-2 text-sm">
            Slots: <span className={isFull ? "text-destructive" : "text-[#10b981]"}>{teamCount}/{tournament.max_teams}</span>
          </div>
        </motion.div>

        {isFull ? (
          <Card className="p-12 text-center">
            <h2 className="text-2xl font-['Orbitron',sans-serif] mb-2 text-destructive">Tournament is full</h2>
            <p className="text-muted-foreground mb-6">All slots have been taken.</p>
            <Button onClick={() => navigate("/tournaments")}>Browse other tournaments</Button>
          </Card>
        ) : !isOpen ? (
          <Card className="p-12 text-center">
            <h2 className="text-2xl font-['Orbitron',sans-serif] mb-2">Registration not open</h2>
            <p className="text-muted-foreground">Status: {tournament.status}</p>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="p-6 space-y-4">
                <h2 className="text-xl font-['Orbitron',sans-serif] flex items-center"><Users className="mr-2 h-5 w-5 text-[#00d4ff]" /> Team Info</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Team Name *</Label>
                    <Input value={teamName} onChange={(e) => setTeamName(e.target.value)} maxLength={50} placeholder="Phoenix Esports" />
                  </div>
                  <div className="space-y-2">
                    <Label>Team Tag</Label>
                    <Input value={teamTag} onChange={(e) => setTeamTag(e.target.value)} maxLength={6} placeholder="PHX" />
                  </div>
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <h2 className="text-xl font-['Orbitron',sans-serif] flex items-center"><User className="mr-2 h-5 w-5 text-[#00d4ff]" /> Captain (In-Game)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Captain Username *</Label>
                    <Input value={captainNick} onChange={(e) => setCaptainNick(e.target.value)} maxLength={50} placeholder="In-game username" />
                  </div>
                  <div className="space-y-2">
                    <Label><Hash className="inline mr-1 h-4 w-4" /> Captain ID *</Label>
                    <Input value={captainGameId} onChange={(e) => setCaptainGameId(e.target.value)} maxLength={50} placeholder="In-game ID" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label><Phone className="inline mr-1 h-4 w-4" /> WhatsApp Number *</Label>
                  <Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} maxLength={20} placeholder="08xxxxxxxxxx" />
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <h2 className="text-xl font-['Orbitron',sans-serif] flex items-center"><CreditCard className="mr-2 h-5 w-5 text-[#00d4ff]" /> Payment</h2>
                <div className="p-4 bg-secondary rounded-lg">
                  <div className="text-sm text-muted-foreground">Total Fee</div>
                  <div className="text-2xl font-['Orbitron',sans-serif] text-[#10b981]">${Number(tournament.entry_fee).toLocaleString()}</div>
                </div>

                <div className="space-y-2">
                  <Label>Choose Payment Method *</Label>
                  <div className="grid gap-3">
                    {PAYMENT_METHODS.map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => setPaymentMethod(m.id)}
                        className={`text-left p-4 rounded-lg border transition-all ${
                          paymentMethod === m.id ? "border-[#00d4ff] bg-[#00d4ff]/10" : "border-border bg-secondary hover:border-[#00d4ff]/50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{m.name}</div>
                            <div className="font-mono text-sm mt-1">{m.number}</div>
                            <div className="text-xs text-muted-foreground">a/n {m.holder}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            {paymentMethod === m.id && <CheckCircle2 className="h-5 w-5 text-[#00d4ff]" />}
                            <Button type="button" size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); copy(m.number); }}>
                              <Copy className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Upload Payment Proof *</Label>
                  <div className="flex items-center gap-3">
                    <label htmlFor="proof" className="flex items-center px-4 py-2 bg-secondary border border-border rounded-md cursor-pointer hover:bg-secondary/80">
                      <Upload className="mr-2 h-4 w-4" /> Choose file
                    </label>
                    <Input id="proof" type="file" accept="image/*" onChange={handleFile} className="hidden" />
                    <span className="text-sm text-muted-foreground truncate">{proof?.name ?? "No file"}</span>
                  </div>
                  {previewUrl && (
                    <img src={previewUrl} alt="proof" className="mt-2 max-h-64 rounded-lg border border-border" />
                  )}
                </div>

                <div className="flex items-start gap-2 pt-2">
                  <Checkbox id="agree" checked={agree} onCheckedChange={(v) => setAgree(!!v)} />
                  <Label htmlFor="agree" className="text-sm font-normal cursor-pointer">
                    I agree to the tournament rules and terms.
                  </Label>
                </div>
              </Card>
            </div>

            <div>
              <Card className="p-6 sticky top-24 space-y-4">
                <h3 className="font-['Orbitron',sans-serif] text-lg">Summary</h3>
                <div className="space-y-2 text-sm">
                  <Row label="Tournament" value={tournament.name} />
                  <Row label="Game" value={tournament.game} />
                  <Row label="Format" value={tournament.format.replace("_", " ")} />
                  <Row label="Team size" value={`${tournament.team_size}v${tournament.team_size}`} />
                  <Row label="Entry fee" value={`$${Number(tournament.entry_fee).toLocaleString()}`} />
                </div>
                <Button type="submit" disabled={submitting} className="w-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">
                  {submitting ? "Submitting..." : "Submit Registration"}
                </Button>
                <p className="text-xs text-muted-foreground">Status will be set to <strong>pending</strong> until admin approves your payment.</p>
              </Card>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right truncate">{value}</span>
    </div>
  );
}
