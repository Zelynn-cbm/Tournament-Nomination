import { Link } from "react-router-dom";
import { Trophy, Users, Calendar, Award } from "lucide-react";
import { Card } from "./ui/card";
import { StatusBadge } from "./StatusBadge";
import { motion } from "motion/react";

interface TournamentCardProps {
  id: string;
  name: string;
  game: string;
  prize: string;
  status: "open" | "ongoing" | "finished" | "upcoming";
  participants: number;
  maxParticipants: number;
  date: string;
  image: string;
}

export function TournamentCard({
  id,
  name,
  game,
  prize,
  status,
  participants,
  maxParticipants,
  date,
  image,
}: TournamentCardProps) {
  return (
    <Link to={`/tournaments/${id}`}>
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        <Card className="overflow-hidden border-border bg-card hover:border-[#00d4ff]/50 transition-all duration-300 group">
          {/* Image */}
          <div className="relative h-48 overflow-hidden">
            <img
              src={image}
              alt={name}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/50 to-transparent" />
            <div className="absolute top-3 right-3">
              <StatusBadge status={status} />
            </div>
            <div className="absolute bottom-3 left-3">
              <span className="text-xs px-2 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white">
                {game}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 space-y-3">
            <h3 className="font-['Orbitron',sans-serif] text-lg text-foreground group-hover:text-[#00d4ff] transition-colors line-clamp-1">
              {name}
            </h3>

            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center space-x-2 text-[#10b981]">
                <Award className="h-4 w-4" />
                <span className="font-medium">{prize}</span>
              </div>
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Users className="h-4 w-4" />
                <span>
                  {participants}/{maxParticipants}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>{date}</span>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Participants</span>
                <span>{Math.round((participants / maxParticipants) * 100)}%</span>
              </div>
              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(participants / maxParticipants) * 100}%` }}
                  transition={{ duration: 1, delay: 0.2 }}
                  className="h-full bg-gradient-to-r from-[#00d4ff] to-[#a855f7] rounded-full"
                />
              </div>
            </div>
          </div>
        </Card>
      </motion.div>
    </Link>
  );
}
