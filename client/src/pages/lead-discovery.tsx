import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Loader2, Plus, Globe, Settings, ExternalLink, AlertCircle, CheckCircle } from "lucide-react";
import DiscoveredContacts from "@/components/crawler/discovered-contacts";
import URLInput from "@/components/crawler/url-input";
import { Link } from "wouter";

export default function LeadDiscovery() {
  const [discoveryResults, setDiscoveryResults] = useState<any>(null);
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const [currentDomain, setCurrentDomain] = useState<string | null>(null);
  const { toast } = useToast();

  // Check API service settings
  const { data: apiSettings = [] } = useQuery<any[]>({
    queryKey: ["/api/settings/services"],
  });

  const enabledServices = apiSettings.filter((s: any) => s.isEnabled);

  const discoverEmailsMutation = useMutation({
    mutationFn: async ({ domain, companyId }: { domain: string; companyId: string }) => {
      const response = await apiRequest("POST", "/api/discover-emails", { domain, companyId });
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

  const handleStartDiscovery = (url: string, companyId: string) => {
    // Extract domain from URL
    let domain = url;
    try {
      const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
      domain = urlObj.hostname;
    } catch (e) {
      // If URL parsing fails, assume it's already a domain
      domain = url.replace(/^https?:\/\//, '').split('/')[0];
    }
    
    setCurrentCompanyId(companyId);
    setCurrentDomain(domain);
    setDiscoveryResults(null);
    discoverEmailsMutation.mutate({ domain, companyId });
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

        {/* URL Input Section */}
        <URLInput 
          onStartCrawl={handleStartDiscovery}
          isLoading={discoverEmailsMutation.isPending}
          disabled={enabledServices.length === 0}
        />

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
        {discoveryResults && discoveryResults.status === "completed" && currentCompanyId && (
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
              companyId={currentCompanyId}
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
