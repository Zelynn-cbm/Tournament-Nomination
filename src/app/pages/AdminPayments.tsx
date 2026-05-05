import { useEffect, useState, useCallback } from "react";
import { motion } from "motion/react";
import { Check, X, Eye, FileImage } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Row = {
  id: string;
  registration_id: string;
  user_id: string;
  amount: number;
  proof_url: string | null;
  status: "pending" | "approved" | "rejected";
  notes: string | null;
  created_at: string | null;
  reg: { team_id: string; status: string; team: { name: string; tag: string | null } | null; tournament: { name: string } | null } | null;
  user: { display_name: string; username: string } | null;
};

export function AdminPayments() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");

  const load = useCallback(async () => {
    setLoading(true);
    const { data: pays } = await supabase
      .from("payments").select("*").order("created_at", { ascending: false });

    const regIds = Array.from(new Set((pays ?? []).map((p) => p.registration_id)));
    const userIds = Array.from(new Set((pays ?? []).map((p) => p.user_id)));

    const [{ data: regs }, { data: users }] = await Promise.all([
      regIds.length
        ? supabase.from("registrations").select("id, team_id, tournament_id, status").in("id", regIds)
        : Promise.resolve({ data: [] as any[] }),
      userIds.length
        ? supabase.from("users").select("id, display_name, username").in("id", userIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const teamIds = Array.from(new Set((regs ?? []).map((r: any) => r.team_id)));
    const tourIds = Array.from(new Set((regs ?? []).map((r: any) => r.tournament_id)));
    const [{ data: teams }, { data: tours }] = await Promise.all([
      teamIds.length ? supabase.from("teams").select("id, name, tag").in("id", teamIds) : Promise.resolve({ data: [] as any[] }),
      tourIds.length ? supabase.from("tournaments").select("id, name").in("id", tourIds) : Promise.resolve({ data: [] as any[] }),
    ]);

    const teamMap = new Map((teams ?? []).map((t: any) => [t.id, t]));
    const tourMap = new Map((tours ?? []).map((t: any) => [t.id, t]));
    const regMap = new Map((regs ?? []).map((r: any) => [r.id, {
      ...r, team: teamMap.get(r.team_id) ?? null, tournament: tourMap.get(r.tournament_id) ?? null,
    }]));
    const userMap = new Map((users ?? []).map((u: any) => [u.id, u]));

    setRows(((pays ?? []) as any[]).map((p) => ({ ...p, reg: regMap.get(p.registration_id) ?? null, user: userMap.get(p.user_id) ?? null })));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const review = async (paymentId: string, regId: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("payments")
      .update({ status, reviewed_at: new Date().toISOString() })
      .eq("id", paymentId);
    if (error) { toast.error(error.message); return; }

    // also update registration status
    const newRegStatus = status === "approved" ? "confirmed" : "rejected";
    await supabase.from("registrations").update({ status: newRegStatus }).eq("id", regId);

    toast.success(`Payment ${status}`);
    load();
  };

  const filtered = rows.filter((r) => r.status === tab);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-['Orbitron',sans-serif] text-3xl mb-1">Payment Review</h1>
        <p className="text-muted-foreground text-sm">Approve or reject team payments</p>
      </motion.div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          {loading ? (
            <Card className="p-8 text-center text-muted-foreground">Loading...</Card>
          ) : filtered.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">No {tab} payments.</Card>
          ) : (
            <div className="grid gap-3">
              {filtered.map((r) => (
                <Card key={r.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-medium">{r.reg?.team?.name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">
                        {r.reg?.tournament?.name ?? ""} · @{r.user?.username} · ${Number(r.amount).toLocaleString()}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Submitted {r.created_at ? new Date(r.created_at).toLocaleString() : ""}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {r.proof_url && (
                        <Button size="sm" variant="outline" onClick={() => setPreviewUrl(r.proof_url)}>
                          <Eye className="h-4 w-4 mr-1" /> Proof
                        </Button>
                      )}
                      {r.status !== "approved" && (
                        <Button size="sm" className="bg-[#10b981] hover:bg-[#10b981]/90 text-white" onClick={() => review(r.id, r.registration_id, "approved")}>
                          <Check className="h-4 w-4 mr-1" /> Approve
                        </Button>
                      )}
                      {r.status !== "rejected" && (
                        <Button size="sm" variant="destructive" onClick={() => review(r.id, r.registration_id, "rejected")}>
                          <X className="h-4 w-4 mr-1" /> Reject
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!previewUrl} onOpenChange={(v) => !v && setPreviewUrl(null)}>
        <DialogContent className="max-w-3xl">
          {previewUrl ? (
            <img src={previewUrl} alt="Proof" className="w-full h-auto rounded" />
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              <FileImage className="h-10 w-10 mx-auto mb-2" /> No proof attached
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
