import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import LeadDiscovery from "@/pages/lead-discovery";
import Contacts from "@/pages/contacts";
import Companies from "@/pages/companies";
import Settings from "@/pages/settings";
import AuthPage from "@/pages/auth";
import MainLayout from "@/components/layout/main-layout";
import { useAuth } from "@/hooks/useAuth";

function Router() {
  const { user, isAuthenticated, isLoading, login, logout } = useAuth();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show auth page if not authenticated
  if (!isAuthenticated) {
    return <AuthPage onLogin={login} />;
  }

  // Show main app for authenticated users
  return (
    <MainLayout user={user} onLogout={logout}>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/lead-discovery" component={LeadDiscovery} />
        <Route path="/contacts" component={Contacts} />
        <Route path="/companies" component={Companies} />
        <Route path="/settings">
          <Settings userRole={user?.role || 'user'} />
        </Route>
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
