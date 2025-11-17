import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, Search, ExternalLink, Loader2, Plus, AlertCircle, CheckCircle, FileText, Download, Trash2, History } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface LinkedInCompany {
  id: string;
  name: string;
  companyUrl?: string;
  website?: string;
  tagline?: string;
  industries?: string;
  staffCount?: string;
  location?: {
    linkedinText?: string;
  };
  followers?: string;
  logo?: string;
  postContent?: string;
  postUrl?: string;
  postDate?: string;
}

export default function LinkedInFinder() {
  const { toast } = useToast();
  // Company search states
  const [searchQuery, setSearchQuery] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [minEmployees, setMinEmployees] = useState("");
  const [maxEmployees, setMaxEmployees] = useState("");
  const [searchResults, setSearchResults] = useState<LinkedInCompany[]>([]);
  
  // Post search states
  const [postKeywords, setPostKeywords] = useState("");
  const [postSearchResults, setPostSearchResults] = useState<LinkedInCompany[]>([]);

  const searchMutation = useMutation({
    mutationFn: async (params: {
      query?: string;
      name?: string;
      industry?: string;
      location?: string;
      employees_min?: number;
      employees_max?: number;
    }) => {
      const res = await apiRequest("POST", "/api/linkedin/search", params);
      return await res.json();
    },
    onSuccess: async (data: any) => {
      if (data.results && Array.isArray(data.results)) {
        setSearchResults(data.results);
        toast({
          title: "Search Complete",
          description: `Found ${data.results.length} companies`,
        });
      } else {
        setSearchResults([]);
        toast({
          title: "No Results",
          description: "No companies found matching your criteria",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Search Failed",
        description: error.message || "An error occurred while searching",
        variant: "destructive",
      });
    },
  });

  const postSearchMutation = useMutation({
    mutationFn: async (keywords: string) => {
      const res = await apiRequest("POST", "/api/linkedin/search-posts", { keywords });
      return await res.json();
    },
    onSuccess: async (data: any) => {
      if (data.companies && Array.isArray(data.companies)) {
        setPostSearchResults(data.companies);
        toast({
          title: "Post Search Complete",
          description: `Found ${data.companies.length} companies from ${data.posts?.length || 0} posts`,
        });
      } else {
        setPostSearchResults([]);
        toast({
          title: "No Results",
          description: "No companies found in posts matching your keywords",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Search Failed",
        description: error.message || "An error occurred while searching posts",
        variant: "destructive",
      });
    },
  });

  const addCompanyMutation = useMutation({
    mutationFn: async (company: LinkedInCompany) => {
      const companyData = {
        name: company.name,
        domain: company.website?.replace(/^https?:\/\//, '').replace(/\/$/, '') || '',
        website: company.website || '',
        description: company.tagline || company.postContent || '',
        industry: company.industries || '',
        size: company.staffCount || '',
        location: company.location?.linkedinText || '',
      };
      const res = await apiRequest("POST", "/api/companies", companyData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({
        title: "Company Added",
        description: "Company has been added to your CRM",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Add Company",
        description: error.message || "An error occurred while adding the company",
        variant: "destructive",
      });
    },
  });

  const { data: searchHistory, isLoading: historyLoading } = useQuery({
    queryKey: ["/api/linkedin/search-history"],
  });

  const deleteHistoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/linkedin/search-history/${id}`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/linkedin/search-history"] });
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
    window.location.href = `/api/linkedin/search-history/${id}/download`;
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
    setSearchResults(results);
    toast({
      title: "Results Loaded",
      description: `Loaded ${results.length} companies from history`,
    });
  };

  const handleSearch = () => {
    const params: any = {};
    
    if (searchQuery.trim()) params.query = searchQuery.trim();
    if (companyName.trim()) params.name = companyName.trim();
    if (industry.trim()) params.industry = industry.trim();
    if (location.trim()) params.location = location.trim();
    if (minEmployees) params.employees_min = parseInt(minEmployees);
    if (maxEmployees) params.employees_max = parseInt(maxEmployees);

    if (Object.keys(params).length === 0) {
      toast({
        title: "Search Criteria Required",
        description: "Please enter at least one search criterion",
        variant: "destructive",
      });
      return;
    }

    searchMutation.mutate(params);
  };

  const handlePostSearch = () => {
    if (!postKeywords.trim()) {
      toast({
        title: "Keywords Required",
        description: "Please enter keywords to search LinkedIn posts",
        variant: "destructive",
      });
      return;
    }

    postSearchMutation.mutate(postKeywords.trim());
  };

  const handleAddCompany = (company: LinkedInCompany) => {
    addCompanyMutation.mutate(company);
  };

  return (
    <>
      <Helmet>
        <title>LinkedIn Finder | EasyLeadFlow</title>
        <meta name="description" content="Discover and import companies from LinkedIn" />
      </Helmet>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex items-center justify-between pb-6 border-b">
          <div className="flex items-center gap-3">
            <Building2 className="h-8 w-8" />
            <div>
              <h1 className="text-2xl font-semibold text-foreground">LinkedIn Finder</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Search and discover companies from LinkedIn
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 mt-6">
          {/* Search Form with Tabs */}
          <Card>
            <Tabs defaultValue="company" className="w-full">
              <CardHeader>
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="company" data-testid="tab-company-search">
                    <Building2 className="h-4 w-4 mr-2" />
                    Direct Company Search
                  </TabsTrigger>
                  <TabsTrigger value="posts" data-testid="tab-post-search">
                    <FileText className="h-4 w-4 mr-2" />
                    Search by Posts
                  </TabsTrigger>
                </TabsList>
              </CardHeader>
              
              <TabsContent value="company">
                <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="search-query">Search Query</Label>
                  <Input
                    id="search-query"
                    placeholder="e.g., SaaS companies in NYC"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    data-testid="input-search-query"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-name">Company Name</Label>
                  <Input
                    id="company-name"
                    placeholder="e.g., Microsoft"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    data-testid="input-company-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    placeholder="e.g., Technology, Healthcare"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    data-testid="input-industry"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g., San Francisco, CA"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    data-testid="input-location"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="min-employees">Min Employees</Label>
                  <Input
                    id="min-employees"
                    type="number"
                    placeholder="e.g., 50"
                    value={minEmployees}
                    onChange={(e) => setMinEmployees(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    data-testid="input-min-employees"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max-employees">Max Employees</Label>
                  <Input
                    id="max-employees"
                    type="number"
                    placeholder="e.g., 500"
                    value={maxEmployees}
                    onChange={(e) => setMaxEmployees(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    data-testid="input-max-employees"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setCompanyName("");
                    setIndustry("");
                    setLocation("");
                    setMinEmployees("");
                    setMaxEmployees("");
                    setSearchResults([]);
                  }}
                  data-testid="button-clear"
                >
                  Clear
                </Button>
                <Button
                  onClick={handleSearch}
                  disabled={searchMutation.isPending}
                  data-testid="button-search"
                >
                  {searchMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4 mr-2" />
                      Search Companies
                    </>
                  )}
                </Button>
              </div>
                </CardContent>
              </TabsContent>

              <TabsContent value="posts">
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="post-keywords">Keywords</Label>
                    <Input
                      id="post-keywords"
                      placeholder="e.g., AI, machine learning, innovation"
                      value={postKeywords}
                      onChange={(e) => setPostKeywords(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handlePostSearch()}
                      data-testid="input-post-keywords"
                    />
                    <p className="text-xs text-muted-foreground">
                      Search LinkedIn posts by keywords and find companies who posted about these topics
                    </p>
                  </div>

                  <div className="flex justify-end gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setPostKeywords("");
                        setPostSearchResults([]);
                      }}
                      data-testid="button-clear-posts"
                    >
                      Clear
                    </Button>
                    <Button
                      onClick={handlePostSearch}
                      disabled={postSearchMutation.isPending}
                      data-testid="button-search-posts"
                    >
                      {postSearchMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Searching Posts...
                        </>
                      ) : (
                        <>
                          <FileText className="h-4 w-4 mr-2" />
                          Search Posts
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </TabsContent>
            </Tabs>
          </Card>

          {/* Results */}
          {searchResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Search Results ({searchResults.length})
                </CardTitle>
                <CardDescription>
                  Companies found matching your search criteria
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[600px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Company</TableHead>
                        <TableHead>Industry</TableHead>
                        <TableHead>Size</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {searchResults.map((company) => (
                        <TableRow key={company.id} data-testid={`row-company-${company.id}`}>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-medium">{company.name}</div>
                              {company.website && (
                                <a
                                  href={company.website}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-muted-foreground hover:underline flex items-center gap-1"
                                >
                                  {company.website}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {company.tagline && (
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {company.tagline}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {company.industries && (
                              <Badge variant="outline">{company.industries}</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {company.staffCount ? (
                              <span className="text-sm">{company.staffCount} employees</span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {company.location?.linkedinText || <span className="text-muted-foreground">-</span>}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              {company.companyUrl && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => window.open(company.companyUrl, '_blank')}
                                  data-testid={`button-linkedin-${company.id}`}
                                >
                                  <ExternalLink className="h-4 w-4 mr-1" />
                                  LinkedIn
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleAddCompany(company)}
                                disabled={addCompanyMutation.isPending}
                                data-testid={`button-add-${company.id}`}
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                Add to CRM
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Post Search Results */}
          {postSearchResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Companies from Posts ({postSearchResults.length})
                </CardTitle>
                <CardDescription>
                  Companies who posted about your keywords on LinkedIn
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[600px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Company</TableHead>
                        <TableHead>Post Preview</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {postSearchResults.map((company) => (
                        <TableRow key={company.id} data-testid={`row-post-company-${company.id}`}>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-medium">{company.name}</div>
                              {company.industries && (
                                <Badge variant="outline" className="text-xs">{company.industries}</Badge>
                              )}
                              {company.location?.linkedinText && (
                                <p className="text-xs text-muted-foreground">{company.location.linkedinText}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {company.postContent && (
                              <div className="space-y-1">
                                <p className="text-sm line-clamp-2">{company.postContent}</p>
                                {company.postUrl && (
                                  <a
                                    href={company.postUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-primary hover:underline flex items-center gap-1"
                                  >
                                    View Post
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              {company.companyUrl && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => window.open(company.companyUrl, '_blank')}
                                  data-testid={`button-linkedin-post-${company.id}`}
                                >
                                  <ExternalLink className="h-4 w-4 mr-1" />
                                  LinkedIn
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleAddCompany(company)}
                                disabled={addCompanyMutation.isPending}
                                data-testid={`button-add-post-${company.id}`}
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                Add to CRM
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* API Not Configured */}
          {!searchMutation.isPending && !postSearchMutation.isPending && searchResults.length === 0 && postSearchResults.length === 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Get Started:</strong> Configure your Harvest API key in the Settings page to start searching for LinkedIn companies.
                Use the tabs above to search directly for companies or find companies through their LinkedIn posts.
              </AlertDescription>
            </Alert>
          )}

          {/* Search History */}
          {searchHistory?.history && searchHistory.history.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Search History
                </CardTitle>
                <CardDescription>
                  View, download, and manage your previous LinkedIn searches
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Search Criteria</TableHead>
                        <TableHead>Results</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {searchHistory.history.map((search: any) => (
                        <TableRow key={search.id} data-testid={`row-history-${search.id}`}>
                          <TableCell className="text-sm">
                            {new Date(search.createdAt).toLocaleDateString()} {new Date(search.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </TableCell>
                          <TableCell>
                            <Badge variant={search.searchType === 'company' ? 'default' : 'secondary'}>
                              {search.searchType === 'company' ? 'Company Search' : 'Post Search'}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm space-y-1">
                              {search.searchType === 'company' ? (
                                <>
                                  {search.searchParams.query && <div><strong>Query:</strong> {search.searchParams.query}</div>}
                                  {search.searchParams.name && <div><strong>Name:</strong> {search.searchParams.name}</div>}
                                  {search.searchParams.industry && <div><strong>Industry:</strong> {search.searchParams.industry}</div>}
                                  {search.searchParams.location && <div><strong>Location:</strong> {search.searchParams.location}</div>}
                                  {(search.searchParams.employees_min || search.searchParams.employees_max) && (
                                    <div><strong>Size:</strong> {search.searchParams.employees_min || 0} - {search.searchParams.employees_max || '∞'} employees</div>
                                  )}
                                </>
                              ) : (
                                <div><strong>Keywords:</strong> {search.searchParams.keywords}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm font-medium">{search.resultsCount} companies</span>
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
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
