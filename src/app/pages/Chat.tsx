import { useState } from "react";
import { motion } from "motion/react";
import { Send, Users } from "lucide-react";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { ScrollArea } from "../components/ui/scroll-area";

interface Message {
  id: number;
  user: string;
  message: string;
  time: string;
  avatar: string;
}

const initialMessages: Message[] = [
  {
    id: 1,
    user: "ProGamer123",
    message: "Hey everyone! Good luck in today's matches!",
    time: "14:20",
    avatar: "PG",
  },
  {
    id: 2,
    user: "SniperKing",
    message: "Thanks! You too 🎯",
    time: "14:22",
    avatar: "SK",
  },
  {
    id: 3,
    user: "TacticalMind",
    message: "Anyone want to practice before the tournament?",
    time: "14:25",
    avatar: "TM",
  },
  {
    id: 4,
    user: "QuickShot",
    message: "I'm down! Let's warm up",
    time: "14:27",
    avatar: "QS",
  },
  {
    id: 5,
    user: "SupportHero",
    message: "When does the bracket get updated?",
    time: "14:30",
    avatar: "SH",
  },
  {
    id: 6,
    user: "Admin",
    message: "Bracket will be updated in 30 minutes. Get ready!",
    time: "14:31",
    avatar: "AD",
  },
];

const onlineUsers = [
  { id: 1, name: "ProGamer123", avatar: "PG", status: "online" },
  { id: 2, name: "SniperKing", avatar: "SK", status: "online" },
  { id: 3, name: "TacticalMind", avatar: "TM", status: "ingame" },
  { id: 4, name: "QuickShot", avatar: "QS", status: "online" },
  { id: 5, name: "SupportHero", avatar: "SH", status: "away" },
];

export function Chat() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>(initialMessages);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    const newMessage: Message = {
      id: messages.length + 1,
      user: "You",
      message: message,
      time: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      avatar: "YU",
    };

    setMessages([...messages, newMessage]);
    setMessage("");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "online":
        return "bg-[#10b981]";
      case "ingame":
        return "bg-[#00d4ff]";
      case "away":
        return "bg-[#f59e0b]";
      default:
        return "bg-muted";
    }
  };

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-['Orbitron',sans-serif] text-4xl mb-2">Tournament Chat</h1>
          <p className="text-muted-foreground">Connect with other players</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Online Users */}
          <div className="lg:col-span-1">
            <Card className="p-4 border-border sticky top-24">
              <div className="flex items-center space-x-2 mb-4">
                <Users className="h-5 w-5 text-[#00d4ff]" />
                <h2 className="font-['Orbitron',sans-serif]">Online</h2>
                <span className="text-xs text-muted-foreground">({onlineUsers.length})</span>
              </div>

              <ScrollArea className="h-[600px]">
                <div className="space-y-2">
                  {onlineUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center space-x-3 p-2 rounded-lg hover:bg-secondary transition-colors cursor-pointer"
                    >
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00d4ff] to-[#a855f7] flex items-center justify-center text-sm font-['Orbitron',sans-serif]">
                          {user.avatar}
                        </div>
                        <div
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card ${getStatusColor(
                            user.status
                          )}`}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{user.name}</div>
                        <div className="text-xs text-muted-foreground capitalize">{user.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </Card>
          </div>

          {/* Chat Area */}
          <div className="lg:col-span-3">
            <Card className="p-6 border-border">
              <div className="flex flex-col h-[700px]">
                {/* Chat Header */}
                <div className="pb-4 border-b border-border mb-4">
                  <h2 className="font-['Orbitron',sans-serif] text-xl"># General</h2>
                  <p className="text-sm text-muted-foreground">Tournament discussion</p>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 pr-4 mb-4">
                  <div className="space-y-6">
                    {messages.map((msg, index) => (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="flex space-x-3"
                      >
                        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-[#00d4ff] to-[#a855f7] flex items-center justify-center text-sm font-['Orbitron',sans-serif]">
                          {msg.avatar}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline space-x-2 mb-1">
                            <span className="font-medium text-[#00d4ff]">{msg.user}</span>
                            <span className="text-xs text-muted-foreground">{msg.time}</span>
                          </div>
                          <p className="text-sm bg-secondary p-3 rounded-lg break-words">{msg.message}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>

                {/* Input */}
                <form onSubmit={handleSendMessage} className="flex gap-3">
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 bg-background border-border h-12"
                  />
                  <Button
                    type="submit"
                    size="lg"
                    className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] hover:opacity-90 text-white border-0 px-8"
                  >
                    <Send className="h-5 w-5" />
                  </Button>
                </form>

                {/* Chat Rules */}
                <div className="mt-4 text-xs text-muted-foreground">
                  <span>Be respectful • No spam • Follow tournament rules</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
