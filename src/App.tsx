import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { Layout } from "./app/components/Layout";
import { AdminRoute } from "./app/components/AdminRoute";
import { AuthProvider } from "./app/hooks/useAuth";
import { Home } from "./app/pages/Home";
import { Login } from "./app/pages/Login";
import { Register } from "./app/pages/Register";
import { TournamentList } from "./app/pages/TournamentList";
import { TournamentDetail } from "./app/pages/TournamentDetail";
import { TournamentRegister } from "./app/pages/TournamentRegister";
import { TournamentLobby } from "./app/pages/TournamentLobby";
import { Match } from "./app/pages/Match";
import { Bracket } from "./app/pages/Bracket";
import { Chat } from "./app/pages/Chat";
import { Leaderboard } from "./app/pages/Leaderboard";
import { Profile } from "./app/pages/Profile";
import { AdminDashboard } from "./app/pages/AdminDashboard";
import { AdminTournamentDetail } from "./app/pages/AdminTournamentDetail";
import { Winners } from "./app/pages/Winners";
import { FriendList } from "./app/pages/FriendList";
import { Invitations } from "./app/pages/Invitations";
import { AdminPayments } from "./app/pages/AdminPayments";
import { NotFound } from "./app/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
        <Routes>
          {/* Admin routes (own layout, protected) */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/tournament/:id"
            element={
              <AdminRoute>
                <AdminTournamentDetail />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <AdminRoute>
                <AdminPayments />
              </AdminRoute>
            }
          />

          {/* User routes */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="tournaments" element={<TournamentList />} />
            <Route path="tournaments/:id" element={<TournamentDetail />} />
            <Route path="tournaments/:id/register" element={<TournamentRegister />} />
            <Route path="tournaments/:id/lobby" element={<TournamentLobby />} />
            <Route path="tournaments/:id/match/:matchId" element={<Match />} />
            <Route path="tournaments/:id/bracket" element={<Bracket />} />
            <Route path="chat" element={<Chat />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="profile" element={<Profile />} />
            <Route path="friends" element={<FriendList />} />
            <Route path="invitations" element={<Invitations />} />
            <Route path="winners/:id" element={<Winners />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
