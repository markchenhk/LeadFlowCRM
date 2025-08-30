import { useLocation } from "wouter";
import { Link } from "wouter";
import { 
  Search, 
  Users, 
  Building, 
  BarChart3, 
  Settings, 
  User,
  Activity
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: Activity },
  { name: "Lead Discovery", href: "/lead-discovery", icon: Search },
  { name: "Contacts", href: "/contacts", icon: Users },
  { name: "Companies", href: "/companies", icon: Building },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border bg-card relative z-10">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Search className="text-primary-foreground" size={16} />
          </div>
          <div>
            <h1 className="font-bold text-lg text-foreground">ProspectFlow</h1>
            <p className="text-xs text-muted-foreground">Lead Intelligence Platform</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4 overflow-hidden">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const IconComponent = item.icon;
            const isActive = location === item.href;
            
            return (
              <li key={item.name}>
                <Link href={item.href}>
                  <span 
                    className={`sidebar-nav-item flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium cursor-pointer relative ${
                      isActive 
                        ? 'active' 
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    data-testid={`nav-link-${item.name.toLowerCase().replace(' ', '-')}`}
                  >
                    <IconComponent size={16} />
                    <span>{item.name}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
            <User className="text-muted-foreground" size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">John Smith</p>
            <p className="text-xs text-muted-foreground truncate">john@company.com</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
