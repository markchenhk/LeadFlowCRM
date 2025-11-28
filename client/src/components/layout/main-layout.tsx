import Sidebar from "./sidebar";
import type { User } from "@shared/schema";

interface MainLayoutProps {
  children: React.ReactNode;
  user?: User | null;
  onLogout?: () => void;
}

export default function MainLayout({ children, user, onLogout }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar user={user} onLogout={onLogout} />
      {/* Main content area - offset for fixed sidebar on desktop, offset for mobile header */}
      <main className="lg:ml-64 pt-14 lg:pt-0 min-h-screen">
        {children}
      </main>
    </div>
  );
}
