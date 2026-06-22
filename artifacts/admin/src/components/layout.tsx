import { Link, useLocation } from "wouter";
import { Activity, Users, Video, Send, Loader2 } from "lucide-react";
import { useHealthCheck } from "@workspace/api-client-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: health, isLoading } = useHealthCheck();

  const navItems = [
    { href: "/", label: "Dashboard", icon: Activity },
    { href: "/users", label: "Users", icon: Users },
    { href: "/jobs", label: "Jobs", icon: Video },
    { href: "/broadcast", label: "Broadcast", icon: Send },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="flex items-center gap-2 font-bold text-lg text-primary tracking-tight">
            <Video className="w-5 h-5" />
            <span>Clipper Admin</span>
          </div>
        </div>
        
        <nav className="flex-1 py-4 flex flex-col gap-1 px-3">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"}`}>
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>System Status</span>
            {isLoading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : health?.status === "ok" ? (
              <div className="flex items-center gap-1.5 text-green-500">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span>Online</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-destructive">
                <div className="w-2 h-2 rounded-full bg-destructive" />
                <span>Error</span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <header className="h-16 flex items-center justify-between px-8 border-b border-border bg-background shrink-0">
          <h1 className="text-xl font-semibold capitalize">
            {location === "/" ? "Dashboard" : location.replace("/", "")}
          </h1>
        </header>
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-6xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
