import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Loader2, Plus, Globe, Settings, ExternalLink, AlertCircle, CheckCircle, Users, Building, MapPin, Briefcase, Filter } from "lucide-react";
import DiscoveredContacts from "@/components/crawler/discovered-contacts";
import URLInput from "@/components/crawler/url-input";
import { Link } from "wouter";

// Storage keys for persistence
const STORAGE_KEYS = {
  DISCOVERY_RESULTS: 'leadDiscovery_results',
  SEARCH_STATE: 'leadDiscovery_searchState'
};

export default function LeadDiscovery() {
  const [discoveryResults, setDiscoveryResults] = useState<any>(null);
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [currentDomain, setCurrentDomain] = useState<string | null>(null);
  const [searchMode, setSearchMode] = useState<'domain' | 'people'>('domain');
  
  // People search filters
  const [jobTitle, setJobTitle] = useState("");
  const [location, setLocation] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [department, setDepartment] = useState("");
  const [seniority, setSeniority] = useState("");

  // Load saved state on component mount
  useEffect(() => {
    try {
      const savedResults = localStorage.getItem(STORAGE_KEYS.DISCOVERY_RESULTS);
      const savedState = localStorage.getItem(STORAGE_KEYS.SEARCH_STATE);
      
      if (savedResults) {
        const results = JSON.parse(savedResults);
        setDiscoveryResults(results);
      }
      
      if (savedState) {
        const state = JSON.parse(savedState);
        setCurrentCompanyId(state.currentCompanyId || null);
        setCurrentDomain(state.currentDomain || null);
        setSearchMode(state.searchMode || 'domain');
        setJobTitle(state.jobTitle || "");
        setLocation(state.location || "");
        setCompanyName(state.companyName || "");
        setDepartment(state.department || "");
        setSeniority(state.seniority || "");
      }
    } catch (error) {
      console.warn('Failed to load saved search state:', error);
    }
  }, []);

  // Save results when they change
  useEffect(() => {
    if (discoveryResults) {
      try {
        localStorage.setItem(STORAGE_KEYS.DISCOVERY_RESULTS, JSON.stringify(discoveryResults));
      } catch (error) {
        console.warn('Failed to save discovery results:', error);
      }
    }
  }, [discoveryResults]);

  // Save search state when it changes
  useEffect(() => {
    const state = {
      currentCompanyId,
      currentDomain,
      searchMode,
      jobTitle,
      location,
      companyName,
      department,
      seniority
    };
    
    try {
      localStorage.setItem(STORAGE_KEYS.SEARCH_STATE, JSON.stringify(state));
    } catch (error) {
      console.warn('Failed to save search state:', error);
    }
  }, [currentCompanyId, currentDomain, searchMode, jobTitle, location, companyName, department, seniority]);
  
  const { toast } = useToast();

  // Check API service settings
  const { data: apiSettings = [] } = useQuery<any[]>({
    queryKey: ["/api/settings/services"],
  });

  const enabledServices = apiSettings.filter((s: any) => s.isEnabled);

  const discoverEmailsMutation = useMutation({
    mutationFn: async (searchData: { domain?: string; companyId?: string; filters?: any }) => {
      const response = await apiRequest("POST", "/api/discover-emails", searchData);
      return response.json();
    },
    onSuccess: (data) => {
      setDiscoveryResults(data);
      toast({
        title: "Email Discovery Complete",
        description: `Found ${data.emailsFound} unique email contacts using ${data.servicesUsed?.join(", ")} services.`,
      });
    },
    onError: (error: any) => {
      const errorMessage = error?.message || "Failed to discover emails. Please try again.";
      toast({
        title: "Discovery Failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const handleStartDiscovery = (companyInput: string) => {
    // Determine if input is a URL or company name
    let searchParams: any = {};
    
    // Check if input looks like a URL
    if (companyInput.includes('.') && (companyInput.startsWith('http') || companyInput.includes('www.') || companyInput.match(/\.[a-z]{2,}$/i))) {
      // Extract domain from URL
      let domain = companyInput;
      try {
        const urlObj = new URL(companyInput.startsWith('http') ? companyInput : `https://${companyInput}`);
        domain = urlObj.hostname.replace('www.', '');
      } catch (e) {
        // If URL parsing fails, clean up the input
        domain = companyInput.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
      }
      searchParams.domain = domain;
      setCurrentDomain(domain);
    } else {
      // Treat as company name
      searchParams.filters = { company_name: companyInput };
      setCurrentDomain(companyInput);
    }
    
    setCurrentCompanyId(null);
    setDiscoveryResults(null);
    discoverEmailsMutation.mutate(searchParams);
  };

  const handlePeopleSearch = () => {
    if (!jobTitle && !location && !companyName && !department) {
      toast({
        title: "Search criteria required",
        description: "Please provide at least one search criterion (job title, location, company, or department).",
        variant: "destructive",
      });
      return;
    }

    const filters = {
      ...(jobTitle && { job_title: jobTitle }),
      ...(location && { location: location }),
      ...(companyName && { company_name: companyName }),
      ...(department && { department: department }),
      ...(seniority && { seniority: seniority }),
    };

    setCurrentDomain(companyName || "People Search");
    setDiscoveryResults(null);
    discoverEmailsMutation.mutate({ filters });
  };


  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Lead Discovery</h2>
            <p className="text-muted-foreground">Discover email contacts using external API services</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-bold text-primary" data-testid="emails-discovered-today">
                {discoveryResults?.emailsFound || 0}
              </div>
              <div className="text-xs text-muted-foreground">Emails discovered</div>
            </div>
            <div className="flex items-center gap-2">
              {enabledServices.length > 0 ? (
                <Badge variant="default" className="text-xs">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  {enabledServices.length} Service{enabledServices.length > 1 ? 's' : ''} Active
                </Badge>
              ) : (
                <Badge variant="destructive" className="text-xs">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  No Services
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* API Service Configuration Check */}
        {enabledServices.length === 0 && (
          <Alert className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <div>
                <strong>No API services configured.</strong> You need to set up at least one email discovery service to find contacts.
              </div>
              <Link href="/settings">
                <Button size="sm" className="ml-4" data-testid="button-configure-services">
                  <Settings className="h-4 w-4 mr-2" />
                  Configure Services
                </Button>
              </Link>
            </AlertDescription>
          </Alert>
        )}

        {/* API Services Status */}
        {enabledServices.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ExternalLink className="h-5 w-5" />
                Active Email Discovery Services
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 flex-wrap">
                {enabledServices.map((service: any) => (
                  <Badge key={service.id} variant="outline" className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" />
                    {service.serviceName.charAt(0).toUpperCase() + service.serviceName.slice(1)}
                    <span className="text-xs opacity-70">
                      ({service.requestsUsed || 0} requests used)
                    </span>
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search Interface */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Contact Discovery
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={searchMode} onValueChange={(value) => setSearchMode(value as 'domain' | 'people')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="domain" className="flex items-center gap-2" data-testid="tab-domain-search">
                  <Globe className="h-4 w-4" />
                  Company Domain Search
                </TabsTrigger>
                <TabsTrigger value="people" className="flex items-center gap-2" data-testid="tab-people-search">
                  <Users className="h-4 w-4" />
                  People Search
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="domain" className="mt-6">
                <URLInput 
                  onStartCrawl={handleStartDiscovery}
                  isLoading={discoverEmailsMutation.isPending}
                  disabled={enabledServices.length === 0}
                />
              </TabsContent>
              
              <TabsContent value="people" className="mt-6">
                <div className="space-y-6">
                  <Alert>
                    <Filter className="h-4 w-4" />
                    <AlertDescription>
                      Search for specific individuals using demographic and professional filters. 
                      Provide at least one search criterion to find targeted prospects.
                    </AlertDescription>
                  </Alert>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="job-title" className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4" />
                        Job Title
                      </Label>
                      <Input
                        id="job-title"
                        placeholder="e.g., Sales Director, Marketing Manager"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        data-testid="input-job-title"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="location" className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        Location
                      </Label>
                      <Input
                        id="location"
                        placeholder="e.g., California, US; Singapore"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        data-testid="input-location"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="company-name" className="flex items-center gap-2">
                        <Building className="h-4 w-4" />
                        Company Name
                      </Label>
                      <Input
                        id="company-name"
                        placeholder="e.g., Google, Microsoft, Salesforce"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        data-testid="input-company-name"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="department">Department</Label>
                      <Input
                        id="department"
                        placeholder="e.g., Sales, Marketing, Engineering"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        data-testid="input-department"
                      />
                    </div>
                    
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="seniority">Seniority Level</Label>
                      <Select value={seniority} onValueChange={setSeniority}>
                        <SelectTrigger data-testid="select-seniority">
                          <SelectValue placeholder="Select seniority level (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="any">Any Level</SelectItem>
                          <SelectItem value="entry">Entry Level</SelectItem>
                          <SelectItem value="mid">Mid Level</SelectItem>
                          <SelectItem value="senior">Senior Level</SelectItem>
                          <SelectItem value="director">Director</SelectItem>
                          <SelectItem value="vp">VP</SelectItem>
                          <SelectItem value="c-level">C-Level</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={handlePeopleSearch}
                    disabled={enabledServices.length === 0 || discoverEmailsMutation.isPending}
                    className="w-full md:w-auto"
                    data-testid="button-start-people-search"
                  >
                    {discoverEmailsMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="mr-2 h-4 w-4" />
                    )}
                    Search People
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Discovery Progress */}
        {discoverEmailsMutation.isPending && (
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="bg-accent rounded-md p-4">
                <div className="flex items-center space-x-3">
                  <div className="discovery-progress">
                    <Loader2 className="animate-spin text-primary" size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium">
                        Discovering emails from {currentDomain}...
                      </span>
                      <span className="text-sm text-muted-foreground">
                        Using {enabledServices.length} API service{enabledServices.length > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all duration-300 animate-pulse" 
                        style={{ width: "45%" }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Discovery Results */}
        {discoveryResults && discoveryResults.status === "completed" && (
          <>
            {/* Results Summary */}
            <Card className="mb-6">
              <CardContent className="p-4">
                <div className="bg-green-50 dark:bg-green-950/20 rounded-md p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium text-green-800 dark:text-green-200">
                          Discovery Complete
                        </p>
                        <p className="text-sm text-green-600 dark:text-green-300">
                          Found {discoveryResults.emailsFound} email contacts from {currentDomain}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">
                        Services used: {discoveryResults.servicesUsed?.join(", ")}
                      </p>
                      {discoveryResults.requestsUsed && (
                        <p className="text-xs text-muted-foreground">
                          {discoveryResults.requestsUsed} API requests
                        </p>
                      )}
                    </div>
                  </div>
                  
                  {discoveryResults.errors && discoveryResults.errors.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-800">
                      <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                        Some services encountered errors:
                      </p>
                      <ul className="text-xs text-amber-600 dark:text-amber-300 mt-1 list-disc list-inside">
                        {discoveryResults.errors.map((error: string, idx: number) => (
                          <li key={idx}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Discovered Contacts */}
            <DiscoveredContacts 
              emails={discoveryResults.emails || []}
              sessionId={discoveryResults.sessionId || ""}
              companyId={currentCompanyId || ""}
            />
          </>
        )}

        {/* Error State */}
        {discoveryResults && discoveryResults.status !== "completed" && (
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="bg-destructive/10 border border-destructive/20 rounded-md p-4">
                <p className="text-destructive font-medium">Discovery Failed</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {discoveryResults.message || "There was an error discovering emails. Please check your API service settings and try again."}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
