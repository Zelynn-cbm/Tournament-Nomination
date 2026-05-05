import { Link } from "react-router-dom";
import { Trophy, Mail, Phone, Instagram } from "lucide-react";

export function Footer() {
  const navLinks = [
    { path: "/", label: "Home" },
    { path: "/tournaments", label: "Tournament" },
    { path: "/leaderboard", label: "Leaderboard" },
    { path: "/profile", label: "Profile" },
  ];

  return (
    <footer className="border-t border-border bg-background/80 backdrop-blur-lg mt-20">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Branding */}
          <div className="space-y-3">
            <Link to="/" className="flex items-center space-x-2 group w-fit">
              <div className="relative">
                <Trophy className="h-7 w-7 text-[#00d4ff] group-hover:text-[#a855f7] transition-colors" />
                <div className="absolute inset-0 blur-xl bg-[#00d4ff] opacity-20 group-hover:opacity-40 transition-opacity" />
              </div>
              <span className="font-['Orbitron',sans-serif] text-lg tracking-wider bg-gradient-to-r from-[#00d4ff] to-[#a855f7] bg-clip-text text-transparent">
                NOMINATION
              </span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Your Arena for Competitive Gaming
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-3">
            <h3 className="font-['Orbitron',sans-serif] text-sm tracking-wider text-foreground">
              NAVIGATION
            </h3>
            <ul className="space-y-2">
              {navLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-muted-foreground hover:text-[#00d4ff] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Social Media */}
          <div className="space-y-3">
            <h3 className="font-['Orbitron',sans-serif] text-sm tracking-wider text-foreground">
              FOLLOW US
            </h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="https://www.instagram.com/nomination2305?igsh=MTdlYnEydWw2YXcwNw=="
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-[#a855f7] transition-colors group"
                >
                  <Instagram className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span>Instagram</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.tiktok.com/@nomination090?_r=1&_t=ZS-95qemsygamo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-[#a855f7] transition-colors group"
                >
                  <svg
                    className="h-4 w-4 group-hover:scale-110 transition-transform"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.94a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.37z" />
                  </svg>
                  <span>TikTok</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-3">
            <h3 className="font-['Orbitron',sans-serif] text-sm tracking-wider text-foreground">
              CONTACT
            </h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="mailto:nomination2305@gmail.com"
                  className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-[#00d4ff] transition-colors group"
                >
                  <Mail className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span>nomination2305@gmail.com</span>
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/6288103806892"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-[#10b981] transition-colors group"
                >
                  <Phone className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span>0881-0380-68926</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-10 pt-6 border-t border-border text-center">
          <p className="text-sm text-muted-foreground">
            © 2026 Nomination. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
