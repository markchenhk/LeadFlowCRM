import { useState } from "react";
import { useLocation } from "wouter";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  Search, 
  Users, 
  Building, 
  Building2,
  BarChart3, 
  Settings, 
  User,
  Activity,
  LogOut,
  UserCog,
  CreditCard,
  Shield,
  Eye,
  Sparkles,
  Menu,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import type { User as UserType, SubscriptionPlan } from "@shared/schema";

const navigation = [
  { name: "Dashboard", href: "/", icon: Activity },
  { name: "Lead Discovery", href: "/lead-discovery", icon: Search },
  { name: "AI Lead Finder", href: "/ai-lead-finder", icon: Sparkles },
  { name: "LinkedIn Finder", href: "/linkedin-finder", icon: Building2 },
  { name: "Contacts", href: "/contacts", icon: Users },
  { name: "Companies", href: "/companies", icon: Building },
  { name: "Account", href: "/account", icon: CreditCard },
  { name: "Integrations", href: "/settings", icon: Settings },
];

const adminNavigation = [
  { name: "Admin Dashboard", href: "/admin", icon: Shield },
  { name: "User Management", href: "/user-management", icon: UserCog },
  { name: "Visitor Analytics", href: "/visitor-analytics", icon: Eye },
];

interface SidebarProps {
  user?: UserType | null;
  onLogout?: () => void;
}

function SidebarContent({ user, onLogout, onNavigate }: SidebarProps & { onNavigate?: () => void }) {
  const [location] = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isAdmin = user?.role === 'admin';

  const { data: subscription } = useQuery<{ user: UserType; plan?: SubscriptionPlan }>({
    queryKey: ["/api/account/subscription"],
    enabled: !!user,
  });
  
  const handleLogout = async () => {
    if (isLoggingOut || !onLogout) return;
    
    setIsLoggingOut(true);
    try {
      await onLogout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleNavClick = () => {
    if (onNavigate) {
      onNavigate();
    }
  };

  return (
    <>
      <div className="p-4 sm:p-6 border-b border-border bg-card relative z-10">
        <Link href="/" onClick={handleNavClick}>
          <div className="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity" data-testid="logo-home-link">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Search className="text-primary-foreground" size={16} />
            </div>
            <div>
              <h1 className="font-bold text-lg text-foreground">EasyLeadFlow</h1>
              <p className="text-xs text-muted-foreground">B2B Lead Discovery Platform</p>
            </div>
          </div>
        </Link>
      </div>
      
      <nav className="flex-1 p-3 sm:p-4 overflow-y-auto">
        <ul className="space-y-1 sm:space-y-2">
          {navigation.map((item) => {
            const IconComponent = item.icon;
            const isActive = location === item.href;
            
            return (
              <li key={item.name}>
                <Link href={item.href} onClick={handleNavClick}>
                  <span 
                    className={`sidebar-nav-item flex items-center space-x-3 px-3 py-2.5 sm:py-2 rounded-md text-sm font-medium cursor-pointer relative ${
                      isActive 
                        ? 'active' 
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    data-testid={`nav-link-${item.name.toLowerCase().replace(' ', '-')}`}
                  >
                    <IconComponent size={18} className="sm:w-4 sm:h-4" />
                    <span>{item.name}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        
        {isAdmin && (
          <div className="mt-6 sm:mt-8">
            <div className="px-3 mb-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Admin</h3>
            </div>
            <ul className="space-y-1 sm:space-y-2">
              {adminNavigation.map((item) => {
                const IconComponent = item.icon;
                const isActive = location === item.href;
                
                return (
                  <li key={item.name}>
                    <Link href={item.href} onClick={handleNavClick}>
                      <span 
                        className={`sidebar-nav-item flex items-center space-x-3 px-3 py-2.5 sm:py-2 rounded-md text-sm font-medium cursor-pointer relative ${
                          isActive 
                            ? 'active' 
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                        data-testid={`nav-link-${item.name.toLowerCase().replace(' ', '-')}`}
                      >
                        <IconComponent size={18} className="sm:w-4 sm:h-4" />
                        <span>{item.name}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>
      
      <div className="p-3 sm:p-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
              <User className="text-primary" size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.username || 'User'}</p>
              <p className="text-xs text-muted-foreground truncate">
                {subscription?.plan ? subscription.plan.displayName : 'Free Plan'}
              </p>
            </div>
          </div>
          {onLogout && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="ml-2 flex-shrink-0"
              data-testid="button-logout"
            >
              <LogOut size={16} />
            </Button>
          )}
        </div>
      </div>
    </>
  );
}

export default function Sidebar({ user, onLogout }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile Header with Hamburger */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Search className="text-primary-foreground" size={16} />
          </div>
          <span className="font-bold text-lg">EasyLeadFlow</span>
        </div>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="sm" className="p-2" data-testid="mobile-menu-toggle">
              <Menu size={24} />
              <span className="sr-only">Open menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] p-0">
            <div className="flex flex-col h-full">
              <SidebarContent 
                user={user} 
                onLogout={onLogout} 
                onNavigate={() => setMobileOpen(false)} 
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-card border-r border-border flex-col fixed left-0 top-0 h-screen">
        <SidebarContent user={user} onLogout={onLogout} />
      </aside>
    </>
  );
}
