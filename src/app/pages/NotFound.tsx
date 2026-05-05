import { Link } from "react-router-dom";
import { Home, Search } from "lucide-react";
import { Button } from "../components/ui/button";

export function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="text-9xl font-['Orbitron',sans-serif] mb-4 bg-gradient-to-r from-[#00d4ff] to-[#a855f7] bg-clip-text text-transparent">
          404
        </div>
        <h1 className="text-3xl font-['Orbitron',sans-serif] mb-4">Page Not Found</h1>
        <p className="text-muted-foreground mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/">
            <Button className="bg-gradient-to-r from-[#00d4ff] to-[#a855f7] hover:opacity-90 text-white border-0">
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
          <Link to="/tournaments">
            <Button variant="outline" className="border-border">
              <Search className="mr-2 h-4 w-4" />
              Browse Tournaments
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
