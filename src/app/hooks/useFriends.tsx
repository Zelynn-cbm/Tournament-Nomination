import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export type Profile = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  last_seen?: string | null;
};

export type FriendWithProfile = {
  friendshipId: string;
  profile: Profile;
};

export type IncomingRequest = {
  friendshipId: string;
  profile: Profile;
};

/**
 * Reusable friends data hook. Backed by `public.friends` + `public.users`.
 */
export function useFriends() {
  const { user } = useAuth();
  const [friends, setFriends] = useState<FriendWithProfile[]>([]);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [outgoing, setOutgoing] = useState<IncomingRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setFriends([]); setIncoming([]); setOutgoing([]); setLoading(false);
      return;
    }
    setLoading(true);

    const { data: rows, error } = await supabase
      .from("friends")
      .select("id, requester_id, addressee_id, status, created_at")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (error) { setLoading(false); return; }

    const otherIds = Array.from(new Set(
      (rows ?? []).map(r => r.requester_id === user.id ? r.addressee_id : r.requester_id)
    ));

    let profileMap = new Map<string, Profile>();
    if (otherIds.length > 0) {
      const { data: profiles } = await supabase
        .from("users")
        .select("id, username, display_name, avatar_url, bio, last_seen")
        .in("id", otherIds);
      profileMap = new Map((profiles ?? []).map(p => [p.id, p as Profile]));
    }

    const accepted: FriendWithProfile[] = [];
    const inc: IncomingRequest[] = [];
    const out: IncomingRequest[] = [];

    for (const r of rows ?? []) {
      const otherId = r.requester_id === user.id ? r.addressee_id : r.requester_id;
      const profile = profileMap.get(otherId);
      if (!profile) continue;
      if (r.status === "accepted") {
        accepted.push({ friendshipId: r.id, profile });
      } else if (r.status === "pending" && r.addressee_id === user.id) {
        inc.push({ friendshipId: r.id, profile });
      } else if (r.status === "pending") {
        out.push({ friendshipId: r.id, profile });
      }
    }

    setFriends(accepted);
    setIncoming(inc);
    setOutgoing(out);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  // Realtime updates
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`friends-changes-${user.id}-${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "friends" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, load]);

  const sendRequest = async (addresseeId: string) => {
    if (!user) return { error: "Not logged in" };
    if (addresseeId === user.id) return { error: "You cannot add yourself" };

    const { data: existing } = await supabase
      .from("friends")
      .select("id, status, requester_id, addressee_id")
      .or(`and(requester_id.eq.${user.id},addressee_id.eq.${addresseeId}),and(requester_id.eq.${addresseeId},addressee_id.eq.${user.id})`)
      .maybeSingle();

    if (existing) {
      if (existing.status === "accepted") return { error: "Already friends" };
      if (existing.requester_id === user.id) return { error: "Request already sent" };
      const { error } = await supabase.from("friends").update({ status: "accepted" }).eq("id", existing.id);
      if (error) return { error: error.message };
      await load();
      return { ok: true, accepted: true };
    }

    const { error } = await supabase.from("friends").insert({
      requester_id: user.id,
      addressee_id: addresseeId,
    });
    if (error) return { error: error.message };
    await load();
    return { ok: true };
  };

  const acceptRequest = async (friendshipId: string) => {
    const { error } = await supabase.from("friends")
      .update({ status: "accepted" }).eq("id", friendshipId);
    if (error) return { error: error.message };
    await load();
    return { ok: true };
  };

  const rejectRequest = async (friendshipId: string) => {
    const { error } = await supabase.from("friends").delete().eq("id", friendshipId);
    if (error) return { error: error.message };
    await load();
    return { ok: true };
  };

  const removeFriend = async (friendshipId: string) => {
    const { error } = await supabase.from("friends").delete().eq("id", friendshipId);
    if (error) return { error: error.message };
    await load();
    return { ok: true };
  };

  const searchByUsername = async (query: string): Promise<Profile[]> => {
    if (!user || !query.trim()) return [];
    const q = query.trim();
    const { data } = await supabase
      .from("users")
      .select("id, username, display_name, avatar_url, bio, last_seen")
      .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
      .neq("id", user.id)
      .limit(20);
    return (data ?? []) as Profile[];
  };

  const searchById = async (id: string): Promise<Profile[]> => {
    if (!user || !id.trim()) return [];
    const q = id.trim();
    // Validate UUID-ish format softly; fall back to exact eq
    const { data } = await supabase
      .from("users")
      .select("id, username, display_name, avatar_url, bio, last_seen")
      .eq("id", q)
      .neq("id", user.id)
      .limit(1);
    return (data ?? []) as Profile[];
  };

  return {
    friends, incoming, outgoing, loading,
    sendRequest, acceptRequest, rejectRequest, removeFriend,
    searchUsers: searchByUsername, searchByUsername, searchById,
    refresh: load,
  };
}
