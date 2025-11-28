import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import LeadDiscovery from "@/pages/lead-discovery";
import Contacts from "@/pages/contacts";
import Companies from "@/pages/companies";
import Settings from "@/pages/settings";
import UserManagement from "@/pages/user-management";
import AdminPage from "@/pages/admin";
import VisitorAnalytics from "@/pages/visitor-analytics";
import AILeadFinder from "@/pages/ai-lead-finder";
import LinkedInFinder from "@/pages/linkedin-finder";
import AuthPage from "@/pages/auth";
import LandingPage from "@/pages/landing";
import FeaturesPage from "@/pages/features";
import PricingPage from "@/pages/pricing";
import AboutPage from "@/pages/about";
import AccountPage from "@/pages/account";
import BlogPage from "@/pages/blog";
import BlogPostPage from "@/pages/blog-post";
import MainLayout from "@/components/layout/main-layout";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";

function Router() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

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

  // Show main app for authenticated users
  if (isAuthenticated) {
    return (
      <MainLayout user={user} onLogout={logout}>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/lead-discovery" component={LeadDiscovery} />
          <Route path="/ai-lead-finder" component={AILeadFinder} />
          <Route path="/linkedin-finder" component={LinkedInFinder} />
          <Route path="/contacts" component={Contacts} />
          <Route path="/companies" component={Companies} />
          <Route path="/user-management" component={UserManagement} />
          <Route path="/admin" component={AdminPage} />
          <Route path="/visitor-analytics" component={VisitorAnalytics} />
          <Route path="/settings">
            <Settings userRole={user?.role || 'user'} />
          </Route>
          <Route path="/account" component={AccountPage} />
          <Route component={NotFound} />
        </Switch>
      </MainLayout>
    );
  }

  // Show auth page if user clicked get started
  if (showAuth) {
    return <AuthPage onLogin={() => setShowAuth(false)} />;
  }

  // Public routes for non-authenticated users
  return (
    <Switch>
      <Route path="/" component={() => <LandingPage onGetStarted={() => setShowAuth(true)} />} />
      <Route path="/features" component={FeaturesPage} />
      <Route path="/pricing" component={PricingPage} />
      <Route path="/about" component={AboutPage} />
      <Route path="/blog" component={BlogPage} />
      <Route path="/blog/:slug" component={BlogPostPage} />
      <Route component={() => <LandingPage onGetStarted={() => setShowAuth(true)} />} />
    </Switch>
  );
}

function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
