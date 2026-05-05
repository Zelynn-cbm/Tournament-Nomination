import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { toast } from "sonner";

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!user) {
    toast.error("Please login to continue");
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    toast.error("Admin access only");
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
