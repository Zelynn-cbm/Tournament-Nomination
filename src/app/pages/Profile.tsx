import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Edit2, Save, Upload, LogIn } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";
import { isOnline } from "../lib/presence";

type UserRow = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  last_seen: string | null;
  created_at: string | null;
};

export function Profile() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ display_name: "", bio: "" });
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("users")
        .select("id, username, display_name, avatar_url, bio, last_seen, created_at")
        .eq("id", user.id)
        .maybeSingle();
      if (data) {
        setProfile(data);
        setForm({ display_name: data.display_name, bio: data.bio ?? "" });
      }
      setLoading(false);
    })();
  }, [user]);

  if (authLoading || loading) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-md mx-auto p-8 text-center">
          <h2 className="font-['Orbitron',sans-serif] text-xl mb-2">Login required</h2>
          <Button onClick={() => navigate("/login")} className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">
            <LogIn className="h-4 w-4 mr-2" /> Login
          </Button>
        </Card>
      </div>
    );
  }

  if (!profile) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Profile not found.</div>;
  }

  const online = isOnline(profile.last_seen);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("users")
      .update({ display_name: form.display_name.trim() || profile.username, bio: form.bio.trim() || null })
      .eq("id", profile.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Profile updated");
    setProfile({ ...profile, display_name: form.display_name, bio: form.bio });
    setEditing(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Max 5MB"); return; }
    setUploading(true);
    const ext = file.name.split(".").pop() || "png";
    const path = `${profile.id}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (upErr) { setUploading(false); toast.error(upErr.message); return; }
    const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
    const { error: updErr } = await supabase.from("users").update({ avatar_url: pub.publicUrl }).eq("id", profile.id);
    setUploading(false);
    if (updErr) { toast.error(updErr.message); return; }
    setProfile({ ...profile, avatar_url: pub.publicUrl });
    toast.success("Avatar updated");
  };

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-['Orbitron',sans-serif] text-4xl mb-2">Profile</h1>
          <p className="text-muted-foreground">Manage your account</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="text-center">
              <div className="relative inline-block mb-4">
                <Avatar className="w-32 h-32 mx-auto">
                  {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt={profile.display_name} />}
                  <AvatarFallback className="bg-gradient-to-br from-[#00d4ff] to-[#a855f7] text-white text-3xl">
                    {profile.display_name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className={`absolute bottom-2 right-2 h-4 w-4 rounded-full border-2 border-background ${online ? "bg-[#10b981]" : "bg-muted-foreground"}`} />
              </div>
              <h2 className="text-2xl font-['Orbitron',sans-serif] mb-1">{profile.display_name}</h2>
              <p className="text-sm text-muted-foreground mb-1">@{profile.username}</p>
              <Badge variant="secondary" className={online ? "text-[#10b981]" : ""}>
                {online ? "Online" : "Offline"}
              </Badge>
              <p className="text-sm text-muted-foreground mt-4 mb-4 min-h-[1.5rem]">{profile.bio || "No bio yet"}</p>

              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
              <Button variant="outline" className="w-full mb-2" onClick={() => fileRef.current?.click()} disabled={uploading}>
                <Upload className="mr-2 h-4 w-4" /> {uploading ? "Uploading..." : "Change Avatar"}
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setEditing(!editing)}>
                <Edit2 className="mr-2 h-4 w-4" /> {editing ? "Cancel" : "Edit Profile"}
              </Button>
            </div>
          </Card>

          <div className="lg:col-span-2">
            <Card className="p-6">
              {editing ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input value={profile.username} disabled />
                    <p className="text-xs text-muted-foreground">Username can't be changed.</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="display">Display Name</Label>
                    <Input id="display" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} maxLength={50} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea id="bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} maxLength={300} rows={4} />
                  </div>
                  <Button onClick={handleSave} disabled={saving} className="w-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">
                    <Save className="mr-2 h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <Row label="Username" value={`@${profile.username}`} />
                  <Row label="Display Name" value={profile.display_name} />
                  <Row label="Bio" value={profile.bio || "—"} />
                  <Row label="Last Seen" value={profile.last_seen ? new Date(profile.last_seen).toLocaleString() : "—"} />
                  <Row label="Member Since" value={profile.created_at ? new Date(profile.created_at).toLocaleDateString() : "—"} />
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-medium text-right break-all">{value}</span>
    </div>
  );
}
