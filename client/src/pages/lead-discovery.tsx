import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Loader2, Plus, Globe } from "lucide-react";
import DiscoveredContacts from "@/components/crawler/discovered-contacts";
import URLInput from "@/components/crawler/url-input";

export default function LeadDiscovery() {
  const [crawlSessionId, setCrawlSessionId] = useState<string | null>(null);
  const [currentCompanyId, setCurrentCompanyId] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: crawlResults, isLoading: resultsLoading } = useQuery<{
    status: string;
    emails?: Array<{
      email: string;
      source: string;
      name?: string;
      title?: string;
    }>;
    pagesScanned?: number;
  }>({
    queryKey: ["/api/crawl", crawlSessionId, "results"],
    enabled: !!crawlSessionId,
    refetchInterval: (query) => {
      // Keep polling if crawling is in progress or pending
      const data = query.state.data;
      if (data?.status === "completed" || data?.status === "failed") {
        return false; // Stop polling
      }
      return 2000; // Continue polling every 2 seconds
    },
    staleTime: 0, // Always refetch to get latest results
    refetchOnWindowFocus: true,
  });

  const startCrawlMutation = useMutation({
    mutationFn: async ({ url, companyId }: { url: string; companyId: string }) => {
      const response = await apiRequest("POST", "/api/crawl", { url, companyId });
      return response.json();
    },
    onSuccess: (data) => {
      setCrawlSessionId(data.sessionId);
      toast({
        title: "Crawling Started",
        description: "Website crawling has begun. This may take a few minutes.",
      });
    },
    onError: () => {
      toast({
        title: "Crawling Failed",
        description: "Failed to start website crawling. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleStartCrawl = (url: string, companyId: string) => {
    setCurrentCompanyId(companyId);
    startCrawlMutation.mutate({ url, companyId });
  };


  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Lead Discovery</h2>
            <p className="text-muted-foreground">Discover email contacts from company websites</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-primary" data-testid="emails-discovered-today">
              {crawlResults?.emails?.length || 0}
            </div>
            <div className="text-xs text-muted-foreground">Emails discovered today</div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* URL Crawler Section */}
        <URLInput 
          onStartCrawl={handleStartCrawl}
          isLoading={startCrawlMutation.isPending}
        />

        {/* Crawling Progress */}
        {crawlSessionId && (crawlResults?.status === "crawling" || crawlResults?.status === "pending") && (
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="bg-accent rounded-md p-4">
                <div className="flex items-center space-x-3">
                  <div className="crawl-progress">
                    <Loader2 className="animate-spin text-primary" size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium">Crawling website...</span>
                      <span className="text-sm text-muted-foreground">
                        {crawlResults?.emails?.length || 0} emails found
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all duration-300" 
                        style={{ width: "65%" }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Discovered Contacts */}
        {crawlSessionId && crawlResults?.status === "completed" && currentCompanyId && (
          <DiscoveredContacts 
            emails={crawlResults.emails || []}
            sessionId={crawlSessionId}
            companyId={currentCompanyId}
          />
        )}

        {/* Error State */}
        {crawlResults?.status === "failed" && (
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="bg-destructive/10 border border-destructive/20 rounded-md p-4">
                <p className="text-destructive font-medium">Crawling Failed</p>
                <p className="text-sm text-muted-foreground mt-1">
                  There was an error crawling the website. Please check the URL and try again.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
