import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Loader2, Plus, Globe, Settings, ExternalLink, AlertCircle, CheckCircle, Users, Building, MapPin, Briefcase, Filter, Upload, FileSpreadsheet, X, Download, History, Trash2 } from "lucide-react";
import DiscoveredContacts from "@/components/crawler/discovered-contacts";
import URLInput from "@/components/crawler/url-input";
import { Link } from "wouter";
import * as XLSX from "xlsx";

// Note: localStorage removed to prevent cross-user data leakage
// Each user's discovery results are now session-specific

export default function LeadDiscovery() {
  const [discoveryResults, setDiscoveryResults] = useState<any>(null);
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [currentDomain, setCurrentDomain] = useState<string | null>(null);
  const [searchMode, setSearchMode] = useState<'domain' | 'people'>('domain');
  
  // CSV bulk processing state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvDomains, setCsvDomains] = useState<string[]>([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });
  const [bulkResults, setBulkResults] = useState<any[]>([]);
  
  // People search filters
  const [jobTitle, setJobTitle] = useState("");
  const [location, setLocation] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [department, setDepartment] = useState("");
  const [seniority, setSeniority] = useState("");

  // State is now session-specific per user - no localStorage persistence

  // Results are now session-only for security

  // Search state is now session-only for security
  
  const { toast } = useToast();

  // Check API service settings
  const { data: apiSettings = [] } = useQuery<any[]>({
    queryKey: ["/api/settings/services"],
  });

  const enabledServices = apiSettings.filter((s: any) => s.isEnabled);

  const queryClient = useQueryClient();

  const discoverEmailsMutation = useMutation({
    mutationFn: async (searchData: { domain?: string; companyId?: string; filters?: any }) => {
      const response = await apiRequest("POST", "/api/discover-emails", searchData);
      return response.json();
    },
    onSuccess: (data) => {
      setDiscoveryResults(data);
      queryClient.invalidateQueries({ queryKey: ["/api/email-discovery/history"] });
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

  const { data: searchHistory, isLoading: historyLoading } = useQuery({
    queryKey: ["/api/email-discovery/history"],
  });

  const deleteHistoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/email-discovery/history/${id}`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-discovery/history"] });
      toast({
        title: "History Deleted",
        description: "Search history has been removed",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Delete Failed",
        description: error.message || "Failed to delete search history",
        variant: "destructive",
      });
    },
  });

  const handleDownloadCSV = (id: string) => {
    window.location.href = `/api/email-discovery/history/${id}/download`;
    toast({
      title: "Download Started",
      description: "Your CSV file is being prepared",
    });
  };

  const handleDeleteHistory = (id: string) => {
    if (confirm("Are you sure you want to delete this search history?")) {
      deleteHistoryMutation.mutate(id);
    }
  };

  const handleViewHistoricalResults = (results: any[]) => {
    setDiscoveryResults({ emails: results, emailsFound: results.length });
    toast({
      title: "Results Loaded",
      description: `Loaded ${results.length} contacts from history`,
    });
  };

  const handleStartDiscovery = (companyInput: string) => {
    // Extract domain from URL/domain input
    let domain = companyInput;
    try {
      const urlObj = new URL(companyInput.startsWith('http') ? companyInput : `https://${companyInput}`);
      domain = urlObj.hostname.replace('www.', '');
    } catch (e) {
      // If URL parsing fails, clean up the input
      domain = companyInput.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    }
    
    const searchParams = { domain };
    setCurrentDomain(domain);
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

  const handleCSVUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setCsvFile(file);
    
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      // Extract domains from first column
      // Smart header detection: skip first row only if it's exactly a header keyword (not a substring match)
      const firstRow = String(jsonData[0]?.[0] || '').toLowerCase().trim();
      const headerKeywords = ['domain', 'url', 'website', 'company', 'site', 'domain name', 'company url', 'website url'];
      const isHeader = headerKeywords.includes(firstRow);
      const startIndex = isHeader ? 1 : 0;
      
      const domains = jsonData
        .slice(startIndex)
        .map(row => {
          const domain = String(row[0] || '').trim();
          // Clean up the domain
          try {
            const urlObj = new URL(domain.startsWith('http') ? domain : `https://${domain}`);
            return urlObj.hostname.replace('www.', '');
          } catch (e) {
            return domain.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
          }
        })
        .filter(domain => domain && domain.length > 0);
      
      setCsvDomains(domains);
      toast({
        title: "CSV Loaded",
        description: `Found ${domains.length} domains ready to process.`,
      });
    } catch (error) {
      toast({
        title: "CSV Parse Error",
        description: "Failed to parse CSV file. Please ensure it has domains in the first column.",
        variant: "destructive",
      });
    }
  };

  const handleBulkProcess = async () => {
    if (csvDomains.length === 0) {
      toast({
        title: "No domains to process",
        description: "Please upload a CSV file first.",
        variant: "destructive",
      });
      return;
    }

    setBulkProcessing(true);
    setBulkProgress({ current: 0, total: csvDomains.length });
    setBulkResults([]);
    setDiscoveryResults(null);

    const results: any[] = [];
    let totalEmails = 0;

    for (let i = 0; i < csvDomains.length; i++) {
      const domain = csvDomains[i];
      setBulkProgress({ current: i + 1, total: csvDomains.length });

      try {
        const response = await apiRequest("POST", "/api/discover-emails", { domain });
        const data = await response.json();
        
        results.push({
          domain,
          status: 'success',
          emailsFound: data.emailsFound || 0,
          emails: data.emails || [],
        });
        
        totalEmails += data.emailsFound || 0;
      } catch (error: any) {
        results.push({
          domain,
          status: 'error',
          error: error.message || 'Unknown error',
          emailsFound: 0,
        });
      }

      // Small delay between requests to avoid overwhelming the API
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setBulkResults(results);
    setBulkProcessing(false);
    
    toast({
      title: "Bulk Processing Complete",
      description: `Processed ${csvDomains.length} domains and found ${totalEmails} total email contacts.`,
    });
  };

  const clearCSV = () => {
    setCsvFile(null);
    setCsvDomains([]);
    setBulkResults([]);
  };

  const exportToCSV = (contacts: any[], filename: string = 'contacts-export') => {
    if (!contacts || contacts.length === 0) {
      toast({
        title: "No contacts to export",
        description: "There are no contacts available to export.",
        variant: "destructive",
      });
      return;
    }

    // Prepare data for CSV export
    const csvData = contacts.map(contact => ({
      'Name': contact.name || contact.fullName || '',
      'Email': contact.email || '',
      'Title': contact.title || contact.position || '',
      'Department': contact.department || '',
      'Phone': contact.phone || contact.phoneNumber || '',
      'Company': contact.companyName || contact.company || '',
      'LinkedIn': contact.linkedinUrl || contact.linkedin || '',
      'Source': contact.source || '',
      'Verified': contact.isVerified || contact.verified || contact.confidence === 'high' ? 'Yes' : 'No',
    }));

    // Create workbook and worksheet
    const ws = XLSX.utils.json_to_sheet(csvData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Contacts');

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    const fullFilename = `${filename}-${timestamp}.csv`;

    // Download the file
    XLSX.writeFile(wb, fullFilename);

    toast({
      title: "Export successful",
      description: `${contacts.length} contacts exported to ${fullFilename}`,
    });
  };

  const exportBulkResultsToCSV = () => {
    // Flatten all contacts from bulk results
    const allContacts = bulkResults
      .filter(r => r.status === 'success' && r.emails && r.emails.length > 0)
      .flatMap(r => r.emails.map((email: any) => ({
        ...email,
        domain: r.domain,
      })));

    exportToCSV(allContacts, 'bulk-contacts-export');
  };


  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Lead Discovery</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-bold text-primary" data-testid="emails-discovered-today">
                {discoveryResults?.emailsFound || 0}
              </div>
              <div className="text-xs text-muted-foreground">Emails discovered</div>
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
                <div className="space-y-6">
                  {/* Single Domain Search */}
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Single Domain Search</Label>
                    <URLInput 
                      onStartCrawl={handleStartDiscovery}
                      isLoading={discoverEmailsMutation.isPending}
                      disabled={enabledServices.length === 0}
                    />
                  </div>

                  {/* CSV Bulk Import */}
                  <div className="pt-6 border-t">
                    <Label className="text-sm font-medium mb-2 block flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4" />
                      Bulk Import from CSV
                    </Label>
                    <Alert className="mb-4">
                      <Upload className="h-4 w-4" />
                      <AlertDescription>
                        Upload a CSV file with domains in the first column. Each domain will be processed to discover email contacts.
                      </AlertDescription>
                    </Alert>

                    {!csvFile ? (
                      <div className="flex items-center gap-4">
                        <Input
                          type="file"
                          accept=".csv,.xlsx,.xls"
                          onChange={handleCSVUpload}
                          disabled={enabledServices.length === 0}
                          className="flex-1"
                          data-testid="input-csv-upload"
                        />
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-accent rounded-lg">
                          <div className="flex items-center gap-3">
                            <FileSpreadsheet className="h-5 w-5 text-primary" />
                            <div>
                              <p className="font-medium" data-testid="text-csv-filename">{csvFile.name}</p>
                              <p className="text-sm text-muted-foreground" data-testid="text-csv-domain-count">
                                {csvDomains.length} domains ready to process
                              </p>
                            </div>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={clearCSV}
                            disabled={bulkProcessing}
                            data-testid="button-clear-csv"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>

                        <Button 
                          onClick={handleBulkProcess}
                          disabled={bulkProcessing || csvDomains.length === 0}
                          className="w-full"
                          data-testid="button-start-bulk-process"
                        >
                          {bulkProcessing ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Processing {bulkProgress.current} of {bulkProgress.total}...
                            </>
                          ) : (
                            <>
                              <Search className="mr-2 h-4 w-4" />
                              Process {csvDomains.length} Domains
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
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
            {discoveryResults.emails && discoveryResults.emails.length > 0 && (
              <div className="mb-4 flex justify-end">
                <Button
                  onClick={() => exportToCSV(discoveryResults.emails, `${currentDomain}-contacts`)}
                  variant="outline"
                  size="sm"
                  data-testid="button-export-discovery-csv"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export to CSV
                </Button>
              </div>
            )}
            <DiscoveredContacts 
              emails={discoveryResults.emails || []}
              sessionId={discoveryResults.sessionId || ""}
              companyId={currentCompanyId || ""}
              searchDomain={currentDomain}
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

        {/* Bulk Processing Results */}
        {bulkResults.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5" />
                  Bulk Processing Results
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" data-testid="text-bulk-total-emails">
                    {bulkResults.reduce((sum, r) => sum + r.emailsFound, 0)} total emails
                  </Badge>
                  {bulkResults.some(r => r.status === 'success' && r.emailsFound > 0) && (
                    <Button
                      onClick={exportBulkResultsToCSV}
                      variant="outline"
                      size="sm"
                      data-testid="button-export-bulk-csv"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export All
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {bulkResults.map((result, index) => (
                  <div 
                    key={index}
                    className="flex items-center justify-between p-3 bg-accent rounded-lg"
                    data-testid={`bulk-result-${index}`}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      {result.status === 'success' ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-destructive" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium" data-testid={`text-bulk-domain-${index}`}>
                          {result.domain}
                        </p>
                        {result.status === 'success' ? (
                          <p className="text-sm text-muted-foreground" data-testid={`text-bulk-emails-${index}`}>
                            {result.emailsFound} email{result.emailsFound !== 1 ? 's' : ''} found
                          </p>
                        ) : (
                          <p className="text-sm text-destructive" data-testid={`text-bulk-error-${index}`}>
                            {result.error}
                          </p>
                        )}
                      </div>
                    </div>
                    {result.status === 'success' && result.emailsFound > 0 && (
                      <Badge variant="outline" data-testid={`badge-bulk-count-${index}`}>
                        {result.emailsFound}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
              
              {bulkResults.some(r => r.status === 'success' && r.emailsFound > 0) && (
                <Alert className="mt-4">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    All discovered contacts have been automatically saved to your database and can be viewed in the Companies page.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {/* Search History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Search History
            </CardTitle>
            <CardDescription>
              View, download, and manage your previous email discovery searches
            </CardDescription>
          </CardHeader>
          <CardContent>
            {(searchHistory as any)?.history && (searchHistory as any).history.length > 0 ? (
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Search Criteria</TableHead>
                      <TableHead>Emails Found</TableHead>
                      <TableHead>Services</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(searchHistory as any).history.map((search: any) => (
                      <TableRow key={search.id} data-testid={`row-history-${search.id}`}>
                        <TableCell className="text-sm">
                          {new Date(search.createdAt).toLocaleDateString()} {new Date(search.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell>
                          <Badge variant={search.searchType === 'domain' ? 'default' : 'secondary'}>
                            {search.searchType === 'domain' ? 'Domain' : 'People'} Search
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="text-sm space-y-1">
                            {search.searchType === 'domain' ? (
                              <div><strong>Domain:</strong> {search.searchParams.domain}</div>
                            ) : (
                              <>
                                {search.searchParams.job_title && <div><strong>Job Title:</strong> {search.searchParams.job_title}</div>}
                                {search.searchParams.company_name && <div><strong>Company:</strong> {search.searchParams.company_name}</div>}
                                {search.searchParams.location && <div><strong>Location:</strong> {search.searchParams.location}</div>}
                                {search.searchParams.department && <div><strong>Department:</strong> {search.searchParams.department}</div>}
                                {search.searchParams.seniority && <div><strong>Seniority:</strong> {search.searchParams.seniority}</div>}
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium">{search.emailsFound} emails</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {search.servicesUsed?.map((service: string, idx: number) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {service}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewHistoricalResults(search.results)}
                              data-testid={`button-view-${search.id}`}
                            >
                              <Search className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownloadCSV(search.id)}
                              data-testid={`button-download-${search.id}`}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              CSV
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteHistory(search.id)}
                              disabled={deleteHistoryMutation.isPending}
                              data-testid={`button-delete-history-${search.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            ) : (
              <div className="text-center py-12">
                <History className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Search History Yet</h3>
                <p className="text-sm text-muted-foreground">
                  Your email discovery searches will appear here. Start by searching for a domain or using people search above.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
