import Sidebar from "./sidebar";
import type { User } from "../../../shared/schema";

interface MainLayoutProps {
  children: React.ReactNode;
  user?: User | null;
  onLogout?: () => void;
}

export default function MainLayout({ children, user, onLogout }: MainLayoutProps) {
  return (
    <div className="flex h-screen">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
