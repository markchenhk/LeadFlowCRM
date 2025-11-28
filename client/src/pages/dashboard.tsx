import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Users, Building, TrendingUp, Target, User, MapPin } from "lucide-react";
import { WorldMap } from "@/components/world-map";
import type { Company, Contact, User as UserType, SubscriptionPlan } from "@shared/schema";
import SEO from "@/components/SEO";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<{
    totalContacts: number;
    totalCompanies: number;
    activeLeads: number;
    successRate: number;
  }>({
    queryKey: ["/api/stats"],
  });

  const { data: recentContacts, isLoading: contactsLoading } = useQuery({
    queryKey: ["/api/contacts"],
    select: (data: (Contact & { company: Company })[]) => data.slice(0, 5),
  });

  const { data: companiesData, isLoading: companiesLoading } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const companies = companiesData?.slice(0, 3);
  const allCompanies = companiesData;

  // Get real user data from auth hook  
  const { data: authData } = useQuery<{ user: UserType }>({
    queryKey: ["/api/auth/me"],
  });
  const currentUser = authData?.user;

  // Get user subscription info
  const { data: subscription } = useQuery<{ user: UserType; plan?: SubscriptionPlan }>({
    queryKey: ["/api/account/subscription"],
  });

  const getStatusColor = (lastContact: string) => {
    const days = Math.floor((Date.now() - new Date(lastContact).getTime()) / (1000 * 60 * 60 * 24));
    if (days <= 3) return "bg-green-500";
    if (days <= 7) return "bg-yellow-500";
    return "bg-gray-400";
  };

  return (
    <>
      <SEO
        title="Dashboard - EasyLeadFlow"
        description="Manage your leads and contacts"
        noindex={true}
      />
      <div className="flex flex-col h-full">
      {/* Header */}
      <header className="bg-gradient-to-r from-card to-accent/30 border-b border-border px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              Dashboard
            </h2>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            {/* User Info */}
            <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 bg-background/50 rounded-lg border flex-1 sm:flex-initial">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                <User className="text-primary-foreground" size={16} />
              </div>
              <div className="text-sm min-w-0">
                <p className="font-medium truncate">{currentUser?.username || 'User'}</p>
                <p className="text-muted-foreground capitalize truncate">
                  {subscription?.plan ? subscription.plan.displayName : 'Free'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
          <Card className="stats-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Contacts</p>
                  <p className="text-xl sm:text-3xl font-bold text-foreground mt-0.5 sm:mt-1" data-testid="stat-total-contacts">
                    {statsLoading ? "..." : stats?.totalContacts || 0}
                  </p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Users className="text-primary w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2 sm:mt-3 font-medium hidden sm:block">+12% from last month</p>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Companies</p>
                  <p className="text-xl sm:text-3xl font-bold text-foreground mt-0.5 sm:mt-1" data-testid="stat-total-companies">
                    {statsLoading ? "..." : stats?.totalCompanies || 0}
                  </p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Building className="text-blue-600 w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2 sm:mt-3 font-medium hidden sm:block">+5% from last month</p>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Active Leads</p>
                  <p className="text-xl sm:text-3xl font-bold text-foreground mt-0.5 sm:mt-1" data-testid="stat-active-leads">
                    {statsLoading ? "..." : stats?.activeLeads || 0}
                  </p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="text-green-600 w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2 sm:mt-3 font-medium hidden sm:block">+23% from last month</p>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Success Rate</p>
                  <p className="text-xl sm:text-3xl font-bold text-foreground mt-0.5 sm:mt-1" data-testid="stat-success-rate">
                    {statsLoading ? "..." : `${stats?.successRate || 0}%`}
                  </p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-orange-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Target className="text-orange-600 w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2 sm:mt-3 font-medium hidden sm:block">+3% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Global Company Map */}
        <Card className="mb-6 sm:mb-8">
          <CardHeader className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="text-primary w-4 h-4 sm:w-5 sm:h-5" />
                <CardTitle className="text-base sm:text-xl font-bold">Global Company Distribution</CardTitle>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {allCompanies?.filter(c => c.location).length || 0} companies across {new Set(allCompanies?.map(c => c.location).filter(Boolean)).size || 0} countries
              </p>
            </div>
          </CardHeader>
          <CardContent>
            {allCompanies ? (
              <WorldMap companies={allCompanies} />
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                Loading company locations...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8">
          {/* Recent Contacts */}
          <Card className="dashboard-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 sm:p-6 pb-3 sm:pb-6">
              <CardTitle className="text-base sm:text-xl font-bold">Recent Contacts</CardTitle>
              <Button variant="ghost" size="sm" className="btn-secondary text-xs sm:text-sm" data-testid="button-view-all-contacts">
                View All
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {contactsLoading ? (
                  <div className="text-sm text-muted-foreground">Loading contacts...</div>
                ) : recentContacts?.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No contacts found</div>
                ) : (
                  recentContacts?.map((contact) => (
                    <div 
                      key={contact.id}
                      className="flex items-center justify-between p-3 hover:bg-accent rounded-md transition-colors"
                      data-testid={`contact-item-${contact.id}`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                          <span className="text-primary-foreground text-xs font-medium">
                            {contact.name ? contact.name.split(' ').map(n => n[0]).join('').toUpperCase() : contact.email[0].toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-sm" data-testid={`contact-name-${contact.id}`}>
                            {contact.name || contact.email.split('@')[0]}
                          </p>
                          <p className="text-xs text-muted-foreground" data-testid={`contact-company-${contact.id}`}>
                            {contact.company.name}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">
                          {new Date(contact.updatedAt).toLocaleDateString()}
                        </p>
                        <span className={`inline-block w-2 h-2 rounded-full ${getStatusColor(contact.updatedAt.toString())}`}></span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Tracked Companies */}
          <Card className="dashboard-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6">
              <CardTitle className="text-xl font-bold">Tracked Companies</CardTitle>
              <Button variant="ghost" size="sm" className="btn-secondary" data-testid="button-manage-companies">
                Manage
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {companiesLoading ? (
                  <div className="text-sm text-muted-foreground">Loading companies...</div>
                ) : companies?.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No companies found</div>
                ) : (
                  companies?.map((company) => (
                    <div 
                      key={company.id}
                      className="flex items-center justify-between"
                      data-testid={`company-item-${company.id}`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                          <Building className="text-primary-foreground" size={16} />
                        </div>
                        <div>
                          <p className="font-medium" data-testid={`company-name-${company.id}`}>
                            {company.name}
                          </p>
                          <p className="text-sm text-muted-foreground" data-testid={`company-domain-${company.id}`}>
                            {company.domain}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium" data-testid={`company-contact-count-${company.id}`}>
                          {company.contactCount} contacts
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {company.lastCrawledAt 
                            ? `Crawled ${new Date(company.lastCrawledAt).toLocaleDateString()}`
                            : "Never crawled"
                          }
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
    </>
  );
}
