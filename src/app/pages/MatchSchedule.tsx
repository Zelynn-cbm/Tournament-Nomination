import { motion } from "motion/react";
import { useParams, Link } from "react-router-dom";
import { Calendar, Clock, MapPin, Users, ExternalLink } from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { StatusBadge } from "../components/StatusBadge";

interface Match {
  id: string;
  team1: string;
  team2: string;
  date: string;
  time: string;
  status: "upcoming" | "ongoing" | "finished";
  score?: string;
  round: string;
}

const matches: Match[] = [
  {
    id: "1",
    team1: "Team Liquid",
    team2: "Sentinels",
    date: "March 28, 2026",
    time: "18:00 UTC",
    status: "finished",
    score: "2-1",
    round: "Quarter Finals",
  },
  {
    id: "2",
    team1: "FaZe Clan",
    team2: "Cloud9",
    date: "March 28, 2026",
    time: "20:00 UTC",
    status: "finished",
    score: "2-0",
    round: "Quarter Finals",
  },
  {
    id: "3",
    team1: "100 Thieves",
    team2: "G2 Esports",
    date: "March 29, 2026",
    time: "18:00 UTC",
    status: "ongoing",
    score: "1-1",
    round: "Quarter Finals",
  },
  {
    id: "4",
    team1: "TSM",
    team2: "NRG",
    date: "March 29, 2026",
    time: "20:00 UTC",
    status: "upcoming",
    round: "Quarter Finals",
  },
  {
    id: "5",
    team1: "Team Liquid",
    team2: "FaZe Clan",
    date: "March 30, 2026",
    time: "19:00 UTC",
    status: "upcoming",
    round: "Semi Finals",
  },
  {
    id: "6",
    team1: "TBD",
    team2: "TBD",
    date: "March 30, 2026",
    time: "21:00 UTC",
    status: "upcoming",
    round: "Semi Finals",
  },
];

export function MatchSchedule() {
  const { id } = useParams();

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-['Orbitron',sans-serif] text-4xl mb-2">Match Schedule</h1>
          <p className="text-muted-foreground">Upcoming and past matches</p>
        </motion.div>

        <div className="space-y-4">
          {matches.map((match, index) => (
            <motion.div
              key={match.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card
                className={`p-6 border-border hover:border-[#00d4ff]/50 transition-colors ${
                  match.status === "ongoing" ? "border-[#00d4ff] shadow-lg shadow-[#00d4ff]/10" : ""
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                  {/* Round & Status */}
                  <div className="flex-shrink-0">
                    <div className="text-sm text-muted-foreground mb-2">{match.round}</div>
                    <StatusBadge status={match.status} />
                  </div>

                  {/* Teams */}
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-[#00d4ff]/20 flex items-center justify-center">
                          <Users className="h-5 w-5 text-[#00d4ff]" />
                        </div>
                        <span className="font-medium">{match.team1}</span>
                      </div>
                      {match.score && (
                        <span className="font-['Orbitron',sans-serif] text-lg text-[#00d4ff]">
                          {match.score.split("-")[0]}
                        </span>
                      )}
                    </div>
                    
                    <div className="text-center text-xs text-muted-foreground my-2">VS</div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-[#a855f7]/20 flex items-center justify-center">
                          <Users className="h-5 w-5 text-[#a855f7]" />
                        </div>
                        <span className="font-medium">{match.team2}</span>
                      </div>
                      {match.score && (
                        <span className="font-['Orbitron',sans-serif] text-lg text-[#a855f7]">
                          {match.score.split("-")[1]}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Match Info */}
                  <div className="flex-shrink-0 space-y-2">
                    <div className="space-y-2 text-sm mb-3">
                      <div className="flex items-center space-x-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>{match.date}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>{match.time}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        <span>Online</span>
                      </div>
                    </div>
                    
                    {(match.status === "ongoing" || match.status === "upcoming") && (
                      <Link to={`/tournaments/${id}/match/${match.id}`}>
                        <Button size="sm" variant="outline" className="w-full border-border">
                          <ExternalLink className="mr-2 h-4 w-4" />
                          View Match
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}