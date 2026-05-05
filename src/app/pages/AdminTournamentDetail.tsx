import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, Trophy, Calendar, Users, DollarSign, Eye, Edit, Check } from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";

interface Match {
  id: number;
  tournamentId: number;
  team1: string;
  team2: string;
  round: string;
  winner: string;
  status: string;
  team1Score?: number;
  team2Score?: number;
  winProof?: string;
}

const mockMatches: Match[] = [
  {
    id: 1,
    tournamentId: 1,
    team1: "Team Liquid",
    team2: "Sentinels",
    round: "Quarter Final",
    winner: "Team Liquid",
    status: "Verified",
    team1Score: 13,
    team2Score: 8,
    winProof: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&h=600&fit=crop"
  },
  {
    id: 4,
    tournamentId: 1,
    team1: "Team Phoenix",
    team2: "Lightning Strike",
    round: "Round of 16",
    winner: "-",
    status: "Pending",
    team1Score: 0,
    team2Score: 0
  },
  {
    id: 5,
    tournamentId: 1,
    team1: "Cloud9",
    team2: "TSM",
    round: "Round of 16",
    winner: "Cloud9",
    status: "Verified",
    team1Score: 13,
    team2Score: 11,
    winProof: "https://images.unsplash.com/photo-1560253023-3ec5d502959f?w=800&h=600&fit=crop"
  },
];

const mockTournament = {
  id: 1,
  name: "Valorant Championship 2026",
  game: "Valorant",
  prize: "$50,000",
  status: "Open",
  participants: 45,
  maxPlayers: 64,
  date: "2026-05-15",
  banner: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&h=400&fit=crop",
  overview: [
    "Premier Valorant tournament featuring top teams from around the world",
    "Double elimination bracket format with best-of-3 matches",
    "Grand finals will be best-of-5 with exclusive streaming coverage"
  ],
  rules: [
    "All matches must be played on official tournament servers",
    "Teams must check-in 30 minutes before match time",
    "Map bans follow standard competitive format",
    "Disconnections: 5-minute grace period for reconnection"
  ]
};

export function AdminTournamentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [matches, setMatches] = useState(mockMatches);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [isMatchDetailOpen, setIsMatchDetailOpen] = useState(false);
  const [isEditMatchOpen, setIsEditMatchOpen] = useState(false);
  const [editMatchData, setEditMatchData] = useState({ team1Score: 0, team2Score: 0, winner: "" });
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const tournamentMatches = matches.filter(m => m.tournamentId === parseInt(id || "1"));

  const handleViewMatchDetail = (match: Match) => {
    setSelectedMatch(match);
    setIsMatchDetailOpen(true);
  };

  const handleOpenEditMatch = (match: Match) => {
    setSelectedMatch(match);
    setEditMatchData({
      team1Score: match.team1Score || 0,
      team2Score: match.team2Score || 0,
      winner: match.winner
    });
    setIsEditMatchOpen(true);
  };

  const handleSaveMatchEdit = () => {
    if (!selectedMatch) return;

    setMatches(matches.map(m =>
      m.id === selectedMatch.id
        ? {
            ...m,
            team1Score: editMatchData.team1Score,
            team2Score: editMatchData.team2Score,
            winner: editMatchData.winner,
            status: "Verified"
          }
        : m
    ));
    setIsEditMatchOpen(false);
    toast.success("Match result updated successfully!");
  };

  const handleVerifyMatch = (matchId: number) => {
    setMatches(matches.map(m => m.id === matchId ? { ...m, status: "Verified" } : m));
    toast.success("Match verified!");
  };

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate("/admin")}
          className="mb-6 hover:text-[#00d4ff]"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Dashboard
        </Button>

        {/* Tournament Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          {mockTournament.banner && (
            <div className="relative w-full h-64 rounded-lg overflow-hidden mb-6 border border-border">
              <img
                src={mockTournament.banner}
                alt={mockTournament.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
              <div className="absolute bottom-6 left-6">
                <h1 className="font-['Orbitron',sans-serif] text-4xl mb-2">{mockTournament.name}</h1>
                <Badge className="bg-[#00d4ff]/20 text-[#00d4ff]">{mockTournament.status}</Badge>
              </div>
            </div>
          )}

          {/* Tournament Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="p-6 border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-muted-foreground">Prize Pool</div>
                <DollarSign className="h-5 w-5 text-[#10b981]" />
              </div>
              <div className="text-2xl font-['Orbitron',sans-serif] text-[#10b981]">
                {mockTournament.prize}
              </div>
            </Card>

            <Card className="p-6 border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-muted-foreground">Participants</div>
                <Users className="h-5 w-5 text-[#00d4ff]" />
              </div>
              <div className="text-2xl font-['Orbitron',sans-serif] text-[#00d4ff]">
                {mockTournament.participants} / {mockTournament.maxPlayers}
              </div>
            </Card>

            <Card className="p-6 border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-muted-foreground">Total Matches</div>
                <Trophy className="h-5 w-5 text-[#a855f7]" />
              </div>
              <div className="text-2xl font-['Orbitron',sans-serif] text-[#a855f7]">
                {tournamentMatches.length}
              </div>
            </Card>

            <Card className="p-6 border-border">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-muted-foreground">Tournament Date</div>
                <Calendar className="h-5 w-5 text-[#f59e0b]" />
              </div>
              <div className="text-sm font-medium text-[#f59e0b]">
                {new Date(mockTournament.date).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </div>
            </Card>
          </div>

          {/* Overview & Rules */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <Card className="p-6 border-border">
              <h3 className="font-['Orbitron',sans-serif] text-xl mb-4 text-[#00d4ff]">Overview</h3>
              <ul className="space-y-2">
                {mockTournament.overview.map((item, index) => (
                  <li key={index} className="text-sm text-muted-foreground flex items-start">
                    <span className="text-[#00d4ff] mr-2">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-6 border-border">
              <h3 className="font-['Orbitron',sans-serif] text-xl mb-4 text-[#a855f7]">Rules</h3>
              <ul className="space-y-2">
                {mockTournament.rules.map((rule, index) => (
                  <li key={index} className="text-sm text-muted-foreground flex items-start">
                    <span className="text-[#a855f7] mr-2">{index + 1}.</span>
                    {rule}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </motion.div>

        {/* Matches Table */}
        <Card className="border-border">
          <div className="p-6 border-b border-border">
            <h2 className="text-xl font-['Orbitron',sans-serif]">Tournament Matches</h2>
            <p className="text-sm text-muted-foreground mt-1">All matches in this tournament</p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border">
                <TableHead>Match</TableHead>
                <TableHead>Round</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Winner</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tournamentMatches.map((match) => (
                <TableRow key={match.id} className="border-border">
                  <TableCell className="font-medium">
                    {match.team1} vs {match.team2}
                  </TableCell>
                  <TableCell className="text-sm">{match.round}</TableCell>
                  <TableCell>
                    <span className="font-['Orbitron',sans-serif] text-sm">
                      {match.team1Score} - {match.team2Score}
                    </span>
                  </TableCell>
                  <TableCell className={match.winner !== "-" ? "text-[#10b981]" : "text-muted-foreground"}>
                    {match.winner}
                  </TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      match.status === "Verified" ? "bg-[#10b981]/20 text-[#10b981]" :
                      "bg-[#f59e0b]/20 text-[#f59e0b]"
                    }`}>
                      {match.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewMatchDetail(match)}
                        className="border-border hover:text-[#00d4ff]"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenEditMatch(match)}
                        className="border-border hover:text-[#00d4ff]"
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      {match.status === "Pending" && (
                        <Button
                          size="sm"
                          className="bg-[#10b981] hover:bg-[#10b981]/90 text-white"
                          onClick={() => handleVerifyMatch(match.id)}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* Match Detail Modal */}
      <Dialog open={isMatchDetailOpen} onOpenChange={setIsMatchDetailOpen}>
        <DialogContent className="bg-card border-border max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-['Orbitron',sans-serif]">Match Detail</DialogTitle>
          </DialogHeader>
          {selectedMatch && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 border-border">
                  <div className="text-sm text-muted-foreground mb-2">Tournament</div>
                  <div className="font-medium text-[#00d4ff]">{mockTournament.name}</div>
                </Card>
                <Card className="p-4 border-border">
                  <div className="text-sm text-muted-foreground mb-2">Round</div>
                  <div className="font-medium">{selectedMatch.round}</div>
                </Card>
              </div>

              {/* Teams & Score */}
              <Card className="p-6 border-border">
                <div className="flex items-center justify-between">
                  <div className="text-center flex-1">
                    <div className="text-lg font-medium mb-2">{selectedMatch.team1}</div>
                    <div className="text-4xl font-['Orbitron',sans-serif] text-[#00d4ff]">
                      {selectedMatch.team1Score || 0}
                    </div>
                  </div>
                  <div className="px-6 text-2xl text-muted-foreground">VS</div>
                  <div className="text-center flex-1">
                    <div className="text-lg font-medium mb-2">{selectedMatch.team2}</div>
                    <div className="text-4xl font-['Orbitron',sans-serif] text-[#a855f7]">
                      {selectedMatch.team2Score || 0}
                    </div>
                  </div>
                </div>
              </Card>

              {/* Winner & Status */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 border-border">
                  <div className="text-sm text-muted-foreground mb-2">Winner</div>
                  <div className="font-medium text-[#10b981]">
                    {selectedMatch.winner !== "-" ? selectedMatch.winner : "TBD"}
                  </div>
                </Card>
                <Card className="p-4 border-border">
                  <div className="text-sm text-muted-foreground mb-2">Status</div>
                  <Badge className={
                    selectedMatch.status === "Verified"
                      ? "bg-[#10b981]/20 text-[#10b981]"
                      : "bg-[#f59e0b]/20 text-[#f59e0b]"
                  }>
                    {selectedMatch.status}
                  </Badge>
                </Card>
              </div>

              {/* Win Proof */}
              {selectedMatch.winProof && (
                <div className="space-y-2">
                  <Label>Win Proof / Screenshot</Label>
                  <div
                    className="relative w-full h-64 rounded-lg overflow-hidden border border-border cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => setPreviewImage(selectedMatch.winProof || null)}
                  >
                    <img
                      src={selectedMatch.winProof}
                      alt="Win Proof"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity">
                      <Eye className="h-8 w-8 text-white" />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setIsMatchDetailOpen(false);
                    handleOpenEditMatch(selectedMatch);
                  }}
                  className="flex-1 bg-[#00d4ff] hover:bg-[#00d4ff]/90"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Result
                </Button>
                {selectedMatch.status === "Pending" && (
                  <Button
                    onClick={() => {
                      handleVerifyMatch(selectedMatch.id);
                      setIsMatchDetailOpen(false);
                    }}
                    className="flex-1 bg-[#10b981] hover:bg-[#10b981]/90"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Verify Match
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Match Modal */}
      <Dialog open={isEditMatchOpen} onOpenChange={setIsEditMatchOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-['Orbitron',sans-serif]">Edit Match Result</DialogTitle>
          </DialogHeader>
          {selectedMatch && (
            <div className="space-y-4">
              <div className="p-4 bg-background rounded-lg border border-border">
                <div className="text-sm text-muted-foreground mb-1">Match</div>
                <div className="font-medium">{selectedMatch.team1} vs {selectedMatch.team2}</div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="team1Score">{selectedMatch.team1} Score</Label>
                  <Input
                    id="team1Score"
                    type="number"
                    value={editMatchData.team1Score}
                    onChange={(e) => setEditMatchData({ ...editMatchData, team1Score: parseInt(e.target.value) || 0 })}
                    className="bg-background border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="team2Score">{selectedMatch.team2} Score</Label>
                  <Input
                    id="team2Score"
                    type="number"
                    value={editMatchData.team2Score}
                    onChange={(e) => setEditMatchData({ ...editMatchData, team2Score: parseInt(e.target.value) || 0 })}
                    className="bg-background border-border"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="winner">Winner</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={editMatchData.winner === selectedMatch.team1 ? "default" : "outline"}
                    onClick={() => setEditMatchData({ ...editMatchData, winner: selectedMatch.team1 })}
                    className={editMatchData.winner === selectedMatch.team1 ? "bg-[#00d4ff] hover:bg-[#00d4ff]/90" : "border-border"}
                  >
                    {selectedMatch.team1}
                  </Button>
                  <Button
                    type="button"
                    variant={editMatchData.winner === selectedMatch.team2 ? "default" : "outline"}
                    onClick={() => setEditMatchData({ ...editMatchData, winner: selectedMatch.team2 })}
                    className={editMatchData.winner === selectedMatch.team2 ? "bg-[#a855f7] hover:bg-[#a855f7]/90" : "border-border"}
                  >
                    {selectedMatch.team2}
                  </Button>
                </div>
              </div>

              <Button onClick={handleSaveMatchEdit} className="w-full bg-[#10b981] hover:bg-[#10b981]/90">
                Save Changes
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Image Preview Modal */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="bg-card border-border max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-['Orbitron',sans-serif]">Win Proof</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <div className="relative aspect-video bg-background rounded-lg overflow-hidden">
              <img
                src={previewImage}
                alt="Win Proof"
                className="w-full h-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
