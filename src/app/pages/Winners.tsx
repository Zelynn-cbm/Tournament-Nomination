import { useParams, Link } from "react-router-dom";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { useEffect } from "react";
import { Trophy, Award, Medal, Star, ArrowLeft, Users, TrendingUp, Target } from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";

export function Winners() {
  const { id } = useParams();

  useEffect(() => {
    // Trigger confetti on mount
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#00d4ff", "#a855f7", "#10b981", "#ec4899"],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#00d4ff", "#a855f7", "#10b981", "#ec4899"],
      });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  const winners = [
    {
      place: 1,
      team: "Team Liquid",
      logo: "🏆",
      prize: "$25,000",
      players: ["ProGamer123", "SniperKing", "TacticalMind", "QuickShot", "SupportHero"],
      stats: { wins: 8, losses: 0, winRate: "100%" },
    },
    {
      place: 2,
      team: "Sentinels",
      logo: "🛡️",
      prize: "$15,000",
      players: ["Player1", "Player2", "Player3", "Player4", "Player5"],
      stats: { wins: 6, losses: 2, winRate: "75%" },
    },
    {
      place: 3,
      team: "FaZe Clan",
      logo: "⚡",
      prize: "$7,000",
      players: ["Gamer1", "Gamer2", "Gamer3", "Gamer4", "Gamer5"],
      stats: { wins: 5, losses: 3, winRate: "62.5%" },
    },
  ];

  const eliminatedTeams = [
    { id: 1, name: "Cloud9", logo: "☁️", lastRound: "Semi Final", status: "Eliminated" },
    { id: 2, name: "100 Thieves", logo: "💯", lastRound: "Quarter Final", status: "Eliminated" },
    { id: 3, name: "G2 Esports", logo: "🎮", lastRound: "Quarter Final", status: "Eliminated" },
    { id: 4, name: "NRG Esports", logo: "⚡", lastRound: "Quarter Final", status: "Eliminated" },
    { id: 5, name: "Evil Geniuses", logo: "👾", lastRound: "Quarter Final", status: "Eliminated" },
    { id: 6, name: "XSET", logo: "✖️", lastRound: "Round of 16", status: "Eliminated" },
    { id: 7, name: "OpTic Gaming", logo: "🎯", lastRound: "Round of 16", status: "Eliminated" },
    { id: 8, name: "Team Envy", logo: "💚", lastRound: "Round of 16", status: "Eliminated" },
  ];

  const tournamentStats = {
    totalTeams: 64,
    totalMatches: 63,
    mvp: {
      name: "ProGamer123",
      team: "Team Liquid",
      kills: 245,
      kd: "1.85",
    },
  };

  const getPlaceColor = (place: number) => {
    switch (place) {
      case 1:
        return "#ffd700"; // Gold
      case 2:
        return "#c0c0c0"; // Silver
      case 3:
        return "#cd7f32"; // Bronze
      default:
        return "#00d4ff";
    }
  };

  const getPlaceIcon = (place: number) => {
    switch (place) {
      case 1:
        return Trophy;
      case 2:
        return Award;
      case 3:
        return Medal;
      default:
        return Star;
    }
  };

  return (
    <div className="min-h-screen py-12 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#ffd700]/5 via-background to-[#a855f7]/5" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMiI+PHBhdGggZD0iTTM2IDM0djItaDJ2LTJoLTJ6bTAtNGgydi0yaC0ydjJ6bS0yLTJ2MmgtMnYyaDJ2LTJoMnYtMmgtMnptMCAydi0yaDJ2MmgtMnptLTItMmgydi0yaC0ydjJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-40" />

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Link to="/tournaments">
            <Button variant="ghost" className="mb-4 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Tournaments
            </Button>
          </Link>

          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
          >
            <Trophy className="h-24 w-24 text-[#ffd700] mx-auto mb-6" />
          </motion.div>

          <h1 className="font-['Orbitron',sans-serif] text-5xl md:text-6xl mb-4 bg-gradient-to-r from-[#ffd700] via-[#00d4ff] to-[#a855f7] bg-clip-text text-transparent">
            Tournament Champions
          </h1>
          <p className="text-xl text-muted-foreground mb-2">Valorant Championship Series 2026</p>
          <p className="text-sm text-muted-foreground">March 26, 2026</p>
        </motion.div>

        {/* Podium */}
        <div className="max-w-5xl mx-auto mb-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-4">
            {/* 2nd Place */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="md:order-1 md:mt-12"
            >
              <Card className="p-8 border-[#c0c0c0] bg-gradient-to-b from-[#c0c0c0]/20 to-transparent text-center">
                <Award className="h-16 w-16 text-[#c0c0c0] mx-auto mb-4" />
                <div className="text-7xl font-['Orbitron',sans-serif] mb-4 text-[#c0c0c0]">2</div>
                <h2 className="text-2xl font-['Orbitron',sans-serif] mb-2">{winners[1].team}</h2>
                <div className="text-3xl font-['Orbitron',sans-serif] text-[#00d4ff] mb-4">
                  {winners[1].prize}
                </div>
                <div className="space-y-2 text-sm text-muted-foreground mb-4">
                  {winners[1].players.map((player, idx) => (
                    <div key={idx}>{player}</div>
                  ))}
                </div>
                <div className="pt-4 border-t border-border">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-muted-foreground mb-1">Wins</div>
                      <div className="font-['Orbitron',sans-serif] text-[#10b981]">{winners[1].stats.wins}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Losses</div>
                      <div className="font-['Orbitron',sans-serif] text-destructive">{winners[1].stats.losses}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Win Rate</div>
                      <div className="font-['Orbitron',sans-serif]">{winners[1].stats.winRate}</div>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* 1st Place */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="md:order-2"
            >
              <Card className="p-10 border-[#ffd700] bg-gradient-to-b from-[#ffd700]/30 to-transparent text-center shadow-2xl shadow-[#ffd700]/20">
                <Trophy className="h-20 w-20 text-[#ffd700] mx-auto mb-6 animate-pulse" />
                <div className="text-8xl font-['Orbitron',sans-serif] mb-6 text-[#ffd700]">1</div>
                <h2 className="text-3xl font-['Orbitron',sans-serif] mb-3">{winners[0].team}</h2>
                <div className="text-4xl font-['Orbitron',sans-serif] text-[#00d4ff] mb-6">
                  {winners[0].prize}
                </div>
                <div className="space-y-2 text-sm text-muted-foreground mb-6">
                  {winners[0].players.map((player, idx) => (
                    <div key={idx} className="font-medium">{player}</div>
                  ))}
                </div>
                <div className="pt-4 border-t border-[#ffd700]/30">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-muted-foreground mb-1">Wins</div>
                      <div className="font-['Orbitron',sans-serif] text-[#10b981] text-lg">{winners[0].stats.wins}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Losses</div>
                      <div className="font-['Orbitron',sans-serif] text-destructive text-lg">{winners[0].stats.losses}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Win Rate</div>
                      <div className="font-['Orbitron',sans-serif] text-lg">{winners[0].stats.winRate}</div>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* 3rd Place */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="md:order-3 md:mt-12"
            >
              <Card className="p-8 border-[#cd7f32] bg-gradient-to-b from-[#cd7f32]/20 to-transparent text-center">
                <Medal className="h-16 w-16 text-[#cd7f32] mx-auto mb-4" />
                <div className="text-7xl font-['Orbitron',sans-serif] mb-4 text-[#cd7f32]">3</div>
                <h2 className="text-2xl font-['Orbitron',sans-serif] mb-2">{winners[2].team}</h2>
                <div className="text-3xl font-['Orbitron',sans-serif] text-[#00d4ff] mb-4">
                  {winners[2].prize}
                </div>
                <div className="space-y-2 text-sm text-muted-foreground mb-4">
                  {winners[2].players.map((player, idx) => (
                    <div key={idx}>{player}</div>
                  ))}
                </div>
                <div className="pt-4 border-t border-border">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-muted-foreground mb-1">Wins</div>
                      <div className="font-['Orbitron',sans-serif] text-[#10b981]">{winners[2].stats.wins}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Losses</div>
                      <div className="font-['Orbitron',sans-serif] text-destructive">{winners[2].stats.losses}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Win Rate</div>
                      <div className="font-['Orbitron',sans-serif]">{winners[2].stats.winRate}</div>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        </div>

        {/* Congratulations Message */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <Card className="p-8 border-[#00d4ff]/50 bg-gradient-to-br from-[#00d4ff]/10 to-[#a855f7]/10">
            <h3 className="font-['Orbitron',sans-serif] text-2xl mb-4">
              🎉 Congratulations to all participants! 🎉
            </h3>
            <p className="text-muted-foreground mb-6">
              Thank you for making this tournament an incredible success. See you in the next championship!
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/">
                <Button variant="outline" className="border-border">
                  Back to Home
                </Button>
              </Link>
              <Link to="/tournaments">
                <Button className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] hover:opacity-90 text-white border-0">
                  Lihat Tournament Lain
                </Button>
              </Link>
            </div>
          </Card>
        </motion.div>

        {/* Tournament Statistics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="max-w-5xl mx-auto mb-16"
        >
          <h2 className="font-['Orbitron',sans-serif] text-3xl mb-8 text-center">
            Statistik Tournament
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 border-border text-center">
              <Users className="h-12 w-12 text-[#00d4ff] mx-auto mb-4" />
              <div className="font-['Orbitron',sans-serif] text-4xl mb-2">
                {tournamentStats.totalTeams}
              </div>
              <div className="text-muted-foreground">Total Tim</div>
            </Card>

            <Card className="p-6 border-border text-center">
              <Target className="h-12 w-12 text-[#a855f7] mx-auto mb-4" />
              <div className="font-['Orbitron',sans-serif] text-4xl mb-2">
                {tournamentStats.totalMatches}
              </div>
              <div className="text-muted-foreground">Total Match</div>
            </Card>

            <Card className="p-6 border-border text-center">
              <TrendingUp className="h-12 w-12 text-[#10b981] mx-auto mb-4" />
              <div className="font-medium text-xl mb-1">{tournamentStats.mvp.name}</div>
              <div className="text-sm text-muted-foreground mb-2">{tournamentStats.mvp.team}</div>
              <Badge className="bg-[#10b981]/20 text-[#10b981] border-0">
                MVP - K/D {tournamentStats.mvp.kd}
              </Badge>
            </Card>
          </div>
        </motion.div>

        {/* Eliminated Teams */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="max-w-5xl mx-auto"
        >
          <h2 className="font-['Orbitron',sans-serif] text-3xl mb-8 text-center">
            Tim yang Tersingkir
          </h2>
          
          <Card className="p-6 border-border">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Nama Tim</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Round Terakhir</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {eliminatedTeams.map((team, index) => (
                    <motion.tr
                      key={team.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.9 + index * 0.05 }}
                      className="border-b border-border/50 hover:bg-secondary/50 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="text-2xl">{team.logo}</div>
                          <span className="font-medium">{team.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-muted-foreground">{team.lastRound}</td>
                      <td className="py-4 px-4">
                        <Badge className="bg-[#ef4444]/20 text-[#ef4444] border-0">
                          {team.status}
                        </Badge>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}