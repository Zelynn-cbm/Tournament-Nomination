import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { AppSidebar } from "./AppSidebar";
import { InvitationListener } from "./InvitationListener";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export function Layout() {
  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center border-b border-border bg-background/80 backdrop-blur-lg sticky top-0 z-50">
            <SidebarTrigger className="ml-2" />
            <div className="flex-1">
              <Navbar />
            </div>
          </div>
          <main className="flex-1">
            <Outlet />
          </main>
          <Footer />
        </div>
        <InvitationListener />
      </div>
    </SidebarProvider>
  );
}
