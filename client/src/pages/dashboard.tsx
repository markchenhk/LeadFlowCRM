import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Users, Building, TrendingUp, Target } from "lucide-react";
import type { Company, Contact } from "@shared/schema";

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

  const { data: companies, isLoading: companiesLoading } = useQuery({
    queryKey: ["/api/companies"],
    select: (data: Company[]) => data.slice(0, 3),
  });

  const getStatusColor = (lastContact: string) => {
    const days = Math.floor((Date.now() - new Date(lastContact).getTime()) / (1000 * 60 * 60 * 24));
    if (days <= 3) return "bg-green-500";
    if (days <= 7) return "bg-yellow-500";
    return "bg-gray-400";
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Lead Discovery Dashboard</h2>
            <p className="text-muted-foreground">Discover and manage email contacts from company websites</p>
          </div>
          <Button data-testid="button-add-company">
            <Plus size={16} className="mr-2" />
            Add Company
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Contacts</p>
                  <p className="text-2xl font-bold" data-testid="stat-total-contacts">
                    {statsLoading ? "..." : stats?.totalContacts || 0}
                  </p>
                </div>
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Users className="text-primary" size={16} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">+12% from last month</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Companies</p>
                  <p className="text-2xl font-bold" data-testid="stat-total-companies">
                    {statsLoading ? "..." : stats?.totalCompanies || 0}
                  </p>
                </div>
                <div className="w-8 h-8 bg-secondary/10 rounded-full flex items-center justify-center">
                  <Building className="text-secondary-foreground" size={16} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">+5% from last month</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Leads</p>
                  <p className="text-2xl font-bold" data-testid="stat-active-leads">
                    {statsLoading ? "..." : stats?.activeLeads || 0}
                  </p>
                </div>
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="text-green-600" size={16} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">+23% from last month</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Success Rate</p>
                  <p className="text-2xl font-bold" data-testid="stat-success-rate">
                    {statsLoading ? "..." : `${stats?.successRate || 0}%`}
                  </p>
                </div>
                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                  <Target className="text-yellow-600" size={16} />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">+3% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Contacts */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-lg font-semibold">Recent Contacts</CardTitle>
              <Button variant="ghost" size="sm" data-testid="button-view-all-contacts">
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
                        <span className={`inline-block w-2 h-2 rounded-full ${getStatusColor(contact.updatedAt)}`}></span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Tracked Companies */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-lg font-semibold">Tracked Companies</CardTitle>
              <Button variant="ghost" size="sm" data-testid="button-manage-companies">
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
  );
}
