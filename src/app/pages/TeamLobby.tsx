import { useState } from "react";
import { motion } from "motion/react";
import { Users, CheckCircle, XCircle, MessageSquare } from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { ScrollArea } from "../components/ui/scroll-area";

interface TeamMember {
  id: string;
  username: string;
  role: string;
  ready: boolean;
  avatar: string;
}

const teamMembers: TeamMember[] = [
  { id: "1", username: "ProGamer123", role: "Captain", ready: true, avatar: "PG" },
  { id: "2", username: "SniperKing", role: "Player", ready: true, avatar: "SK" },
  { id: "3", username: "TacticalMind", role: "Player", ready: false, avatar: "TM" },
  { id: "4", username: "QuickShot", role: "Player", ready: true, avatar: "QS" },
  { id: "5", username: "SupportHero", role: "Player", ready: false, avatar: "SH" },
];

const chatMessages = [
  { id: 1, user: "ProGamer123", message: "Everyone ready?", time: "14:30" },
  { id: 2, user: "SniperKing", message: "Yes, ready to go!", time: "14:31" },
  { id: 3, user: "QuickShot", message: "Let's win this!", time: "14:32" },
];

export function TeamLobby() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState(chatMessages);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setMessages([
      ...messages,
      {
        id: messages.length + 1,
        user: "You",
        message: message,
        time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setMessage("");
  };

  const readyCount = teamMembers.filter((m) => m.ready).length;

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-['Orbitron',sans-serif] text-4xl mb-2">Team Lobby</h1>
          <p className="text-muted-foreground">Prepare your team for the match</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Team Members */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 border-border">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-['Orbitron',sans-serif]">Team Members</h2>
                <div className="text-sm">
                  <span className="text-[#10b981]">{readyCount}</span>
                  <span className="text-muted-foreground">/{teamMembers.length} Ready</span>
                </div>
              </div>

              <div className="space-y-3">
                {teamMembers.map((member, index) => (
                  <motion.div
                    key={member.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center justify-between p-4 bg-secondary rounded-lg"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00d4ff] to-[#a855f7] flex items-center justify-center font-['Orbitron',sans-serif]">
                        {member.avatar}
                      </div>
                      <div>
                        <div className="font-medium">{member.username}</div>
                        <div className="text-sm text-muted-foreground">{member.role}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {member.ready ? (
                        <>
                          <CheckCircle className="h-5 w-5 text-[#10b981]" />
                          <span className="text-sm text-[#10b981]">Ready</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-5 w-5 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">Not Ready</span>
                        </>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="mt-6 flex gap-3">
                <Button className="flex-1 bg-gradient-to-r from-[#10b981] to-[#10b981]/80 hover:opacity-90 text-white border-0">
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Ready Up
                </Button>
                <Button variant="outline" className="flex-1 border-border">
                  Leave Team
                </Button>
              </div>
            </Card>

            {/* Match Info */}
            <Card className="p-6 border-[#00d4ff] bg-[#00d4ff]/5">
              <h3 className="font-['Orbitron',sans-serif] text-lg mb-4">Next Match</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Opponent:</span>
                  <span className="font-medium">Team Sentinels</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Time:</span>
                  <span className="font-medium">March 29, 2026 - 20:00 UTC</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Round:</span>
                  <span className="font-medium">Quarter Finals</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Chat */}
          <div className="lg:col-span-1">
            <Card className="p-6 border-border h-[600px] flex flex-col">
              <div className="flex items-center space-x-2 mb-4">
                <MessageSquare className="h-5 w-5 text-[#00d4ff]" />
                <h2 className="text-xl font-['Orbitron',sans-serif]">Team Chat</h2>
              </div>

              <ScrollArea className="flex-1 pr-4 mb-4">
                <div className="space-y-4">
                  {messages.map((msg) => (
                    <div key={msg.id} className="space-y-1">
                      <div className="flex items-baseline space-x-2">
                        <span className="text-sm font-medium text-[#00d4ff]">{msg.user}</span>
                        <span className="text-xs text-muted-foreground">{msg.time}</span>
                      </div>
                      <p className="text-sm bg-secondary p-3 rounded-lg">{msg.message}</p>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-background border-border"
                />
                <Button type="submit" size="icon" className="bg-[#00d4ff] hover:bg-[#00d4ff]/90">
                  →
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
