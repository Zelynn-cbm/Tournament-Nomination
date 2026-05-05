import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, UserPlus, Search, UserMinus, Check, X, LogIn } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useAuth } from "../hooks/useAuth";
import { useFriends, type Profile } from "../hooks/useFriends";
import { FriendProfilePopup } from "../components/FriendProfilePopup";
import { isOnline } from "../lib/presence";

export function FriendList() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const {
    friends, incoming, outgoing, loading,
    sendRequest, acceptRequest, rejectRequest, removeFriend,
    searchByUsername, searchById,
  } = useFriends();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [popupId, setPopupId] = useState<string | null>(null);

  const runSearch = async (mode: "username" | "id") => {
    if (!user) return;
    if (!query.trim()) { toast.error("Enter a search query"); return; }
    setSearching(true);
    setHasSearched(true);
    const r = mode === "username" ? await searchByUsername(query) : await searchById(query);
    setResults(r);
    setSearching(false);
  };

  if (authLoading) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-md mx-auto p-8 text-center">
          <Users className="h-12 w-12 text-[#00d4ff] mx-auto mb-4" />
          <h2 className="font-['Orbitron',sans-serif] text-xl mb-2">Login required</h2>
          <p className="text-muted-foreground mb-6">You must be logged in to view your friend list.</p>
          <Button
            onClick={() => navigate("/login")}
            className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] hover:opacity-90 text-white border-0"
          >
            <LogIn className="h-4 w-4 mr-2" />
            Login
          </Button>
        </Card>
      </div>
    );
  }

  const friendIds = new Set(friends.map(f => f.profile.id));
  const outgoingIds = new Set(outgoing.map(o => o.profile.id));
  const incomingIds = new Set(incoming.map(i => i.profile.id));

  const handleAdd = async (id: string) => {
    const res = await sendRequest(id);
    if (res?.error) toast.error(res.error);
    else if (res?.accepted) toast.success("Friend request accepted!");
    else toast.success("Friend request sent");
  };

  const handleAccept = async (fid: string) => {
    const r = await acceptRequest(fid);
    if (r?.error) toast.error(r.error); else toast.success("Friend added");
  };

  const handleReject = async (fid: string) => {
    const r = await rejectRequest(fid);
    if (r?.error) toast.error(r.error); else toast.info("Request rejected");
  };

  const handleRemove = async (fid: string) => {
    const r = await removeFriend(fid);
    if (r?.error) toast.error(r.error); else toast.info("Friend removed");
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex items-center gap-3">
        <Users className="h-7 w-7 text-[#00d4ff]" />
        <div>
          <h1 className="font-['Orbitron',sans-serif] text-3xl bg-gradient-to-r from-[#00d4ff] to-[#a855f7] bg-clip-text text-transparent">
            FRIEND LIST
          </h1>
          <p className="text-sm text-muted-foreground">Manage your gaming squad</p>
        </div>
      </div>

      <Tabs defaultValue="friends" className="w-full">
        <TabsList className="grid grid-cols-3 w-full max-w-md mb-6">
          <TabsTrigger value="friends">
            Friends {friends.length > 0 && <Badge variant="secondary" className="ml-2">{friends.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="requests">
            Requests {incoming.length > 0 && <Badge className="ml-2 bg-[#a855f7]">{incoming.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="find">Find</TabsTrigger>
        </TabsList>

        {/* FRIENDS TAB */}
        <TabsContent value="friends">
          <div className="grid gap-3">
            {loading ? (
              <Card className="p-8 text-center text-muted-foreground">Loading...</Card>
            ) : friends.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground">
                No friends yet. Use the <span className="text-[#00d4ff]">Find</span> tab to add some!
              </Card>
            ) : (
              friends.map(({ friendshipId, profile }) => (
                <FriendCard
                  key={friendshipId}
                  profile={profile}
                  onClick={() => setPopupId(profile.id)}
                  actions={
                    <Button size="icon" variant="ghost" title="Remove" onClick={(e) => { e.stopPropagation(); handleRemove(friendshipId); }}>
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  }
                />
              ))
            )}
          </div>
        </TabsContent>

        {/* REQUESTS TAB */}
        <TabsContent value="requests">
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-2">Incoming</h3>
              <div className="grid gap-3">
                {incoming.length === 0 ? (
                  <Card className="p-6 text-center text-muted-foreground text-sm">No incoming requests</Card>
                ) : (
                  incoming.map(({ friendshipId, profile }) => (
                    <FriendCard
                      key={friendshipId}
                      profile={profile}
                      actions={
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleAccept(friendshipId)}
                            className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] hover:opacity-90 text-white border-0"
                          >
                            <Check className="h-4 w-4 mr-1" /> Accept
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleReject(friendshipId)}>
                            <X className="h-4 w-4 mr-1" /> Reject
                          </Button>
                        </>
                      }
                    />
                  ))
                )}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-2">Sent</h3>
              <div className="grid gap-3">
                {outgoing.length === 0 ? (
                  <Card className="p-6 text-center text-muted-foreground text-sm">No pending sent requests</Card>
                ) : (
                  outgoing.map(({ friendshipId, profile }) => (
                    <FriendCard
                      key={friendshipId}
                      profile={profile}
                      actions={
                        <Button size="sm" variant="outline" onClick={() => handleReject(friendshipId)}>
                          Cancel
                        </Button>
                      }
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* FIND TAB */}
        <TabsContent value="find">
          <div className="mb-4 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Username, display name, or User ID..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runSearch("username")}
                className="pl-9"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => runSearch("username")}
                disabled={searching}
                className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] hover:opacity-90 text-white border-0"
              >
                <Search className="h-4 w-4 mr-1" /> Search Username
              </Button>
              <Button
                onClick={() => runSearch("id")}
                disabled={searching}
                variant="outline"
              >
                <Search className="h-4 w-4 mr-1" /> Search ID
              </Button>
            </div>
          </div>

          <div className="grid gap-3">
            {!hasSearched ? (
              <Card className="p-8 text-center text-muted-foreground">
                Type a username or User ID and click search.
              </Card>
            ) : searching ? (
              <Card className="p-8 text-center text-muted-foreground">Searching...</Card>
            ) : results.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground">No users found.</Card>
            ) : (
              results.map((profile) => {
                const isFriend = friendIds.has(profile.id);
                const sent = outgoingIds.has(profile.id);
                const incomingFromThem = incomingIds.has(profile.id);
                return (
                  <FriendCard
                    key={profile.id}
                    profile={profile}
                    actions={
                      isFriend ? (
                        <Badge variant="secondary">Friends</Badge>
                      ) : sent ? (
                        <Badge variant="secondary">Request sent</Badge>
                      ) : incomingFromThem ? (
                        <Button
                          size="sm"
                          onClick={() => handleAdd(profile.id)}
                          className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] hover:opacity-90 text-white border-0"
                        >
                          <Check className="h-4 w-4 mr-1" /> Accept
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleAdd(profile.id)}
                          className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] hover:opacity-90 text-white border-0"
                        >
                          <UserPlus className="h-4 w-4 mr-1" /> Add Friend
                        </Button>
                      )
                    }
                  />
                );
              })
            )}
          </div>
        </TabsContent>
      </Tabs>

      <FriendProfilePopup userId={popupId} open={!!popupId} onOpenChange={(v) => !v && setPopupId(null)} />
    </div>
  );
}

function FriendCard({ profile, actions, onClick }: { profile: Profile; actions: React.ReactNode; onClick?: () => void }) {
  const online = isOnline(profile.last_seen);
  return (
    <Card
      onClick={onClick}
      className={`p-4 flex items-center gap-4 hover:border-[#00d4ff]/50 transition-colors ${onClick ? "cursor-pointer" : ""}`}
    >
      <div className="relative">
        <Avatar className="h-12 w-12">
          {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt={profile.display_name} />}
          <AvatarFallback className="bg-gradient-to-br from-[#00d4ff] to-[#a855f7] text-white">
            {profile.display_name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background ${online ? "bg-[#10b981]" : "bg-muted-foreground"}`} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{profile.display_name}</div>
        <div className="text-xs text-muted-foreground truncate">@{profile.username} · {online ? "online" : "offline"}</div>
      </div>

      <div className="flex gap-2 items-center shrink-0" onClick={(e) => e.stopPropagation()}>{actions}</div>
    </Card>
  );
}
