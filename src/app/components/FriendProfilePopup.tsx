import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserMinus, UserPlus, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "../hooks/useAuth";
import { useFriends, type Profile } from "../hooks/useFriends";
import { isOnline } from "../lib/presence";
import { toast } from "sonner";

type Props = {
  userId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Optional: when set, allow Invite-to-Team if current user is captain of this team */
  inviteTeamId?: string | null;
};

export function FriendProfilePopup({ userId, open, onOpenChange, inviteTeamId }: Props) {
  const { user } = useAuth();
  const { friends, sendRequest, removeFriend } = useFriends();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [isCaptain, setIsCaptain] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [alreadyInTeam, setAlreadyInTeam] = useState(false);
  const [alreadyInvited, setAlreadyInvited] = useState(false);

  useEffect(() => {
    if (!open || !userId) return;
    setLoading(true);
    supabase
      .from("users")
      .select("id, username, display_name, avatar_url, bio, last_seen")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        setProfile(data as Profile | null);
        setLoading(false);
      });
  }, [open, userId]);

  useEffect(() => {
    if (!open || !inviteTeamId || !user) {
      setIsCaptain(false); setAlreadyInTeam(false); setAlreadyInvited(false); return;
    }
    supabase
      .from("teams")
      .select("captain_id")
      .eq("id", inviteTeamId)
      .maybeSingle()
      .then(({ data }) => setIsCaptain(data?.captain_id === user.id));
  }, [open, inviteTeamId, user]);

  // Check if invitee is already in team or already invited
  useEffect(() => {
    if (!open || !inviteTeamId || !userId) {
      setAlreadyInTeam(false); setAlreadyInvited(false); return;
    }
    (async () => {
      const [{ data: tm }, { data: inv }] = await Promise.all([
        supabase.from("team_members").select("id").eq("team_id", inviteTeamId).eq("user_id", userId).maybeSingle(),
        supabase.from("invitations").select("id").eq("team_id", inviteTeamId).eq("invitee_id", userId).eq("status", "pending").maybeSingle(),
      ]);
      setAlreadyInTeam(!!tm);
      setAlreadyInvited(!!inv);
    })();
  }, [open, inviteTeamId, userId]);

  const friendship = friends.find((f) => f.profile.id === userId);
  const isFriend = !!friendship;
  const isSelf = user?.id === userId;
  const online = isOnline(profile?.last_seen);

  const handleInvite = async () => {
    if (!inviteTeamId || !userId || !user) return;
    if (alreadyInTeam) { toast.info("Already in team"); return; }
    if (alreadyInvited) { toast.info("Already invited"); return; }
    setInviting(true);
    const { error } = await supabase.from("invitations").insert({
      team_id: inviteTeamId, inviter_id: user.id, invitee_id: userId,
    });
    setInviting(false);
    if (error) { toast.error(error.message); return; }
    setAlreadyInvited(true);
    toast.success("Invitation sent!");
  };

  const handleAdd = async () => {
    if (!userId) return;
    const r = await sendRequest(userId);
    if (r?.error) toast.error(r.error); else toast.success("Friend request sent");
  };

  const handleRemove = async () => {
    if (!friendship) return;
    const r = await removeFriend(friendship.friendshipId);
    if (r?.error) toast.error(r.error); else { toast.info("Friend removed"); onOpenChange(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-['Orbitron',sans-serif]">Player Profile</DialogTitle>
        </DialogHeader>

        {loading || !profile ? (
          <div className="py-10 text-center text-muted-foreground">Loading...</div>
        ) : (
          <div className="text-center">
            <div className="relative inline-block mb-3">
              <Avatar className="w-24 h-24 mx-auto">
                {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt={profile.display_name} />}
                <AvatarFallback className="bg-gradient-to-br from-[#00d4ff] to-[#a855f7] text-white text-2xl">
                  {profile.display_name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className={`absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-background ${online ? "bg-[#10b981]" : "bg-muted-foreground"}`} />
            </div>
            <div className="text-lg font-medium">{profile.display_name}</div>
            <div className="text-sm text-muted-foreground mb-2">@{profile.username}</div>
            <Badge variant="secondary" className={online ? "text-[#10b981]" : ""}>
              {online ? "Online" : "Offline"}
            </Badge>
            <p className="text-sm text-muted-foreground mt-3 min-h-[1.5rem]">{profile.bio || "No bio"}</p>

            {!isSelf && (
              <div className="mt-5 grid gap-2">
                {inviteTeamId && isCaptain && isFriend && (
                  alreadyInTeam ? (
                    <Button disabled variant="secondary"><Check className="h-4 w-4 mr-1" /> In Team</Button>
                  ) : alreadyInvited ? (
                    <Button disabled variant="secondary"><UserPlus className="h-4 w-4 mr-1" /> Invited</Button>
                  ) : (
                    <Button onClick={handleInvite} disabled={inviting} className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">
                      <UserPlus className="h-4 w-4 mr-1" /> Invite to Team
                    </Button>
                  )
                )}
                {isFriend ? (
                  <Button variant="outline" onClick={handleRemove}>
                    <UserMinus className="h-4 w-4 mr-1" /> Remove Friend
                  </Button>
                ) : (
                  <Button onClick={handleAdd} className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] text-white border-0">
                    <Check className="h-4 w-4 mr-1" /> Add Friend
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
