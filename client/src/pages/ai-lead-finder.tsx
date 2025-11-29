import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, ThumbsUp, ThumbsDown, Building2, TrendingUp, CheckCircle, XCircle, Loader2, ExternalLink, ShieldCheck, Tag, X, Trash2, AlertTriangle, Globe, RefreshCw, LayoutGrid, List, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { LeadRecommendation, Company } from "@shared/schema";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type RecommendationWithCompany = LeadRecommendation & { company?: Company };

interface PreviewLead {
  name: string;
  domain: string;
  industry?: string;
  companySize?: string;
  location?: string;
  matchScore: number;
  matchingAttributes?: string[];
  reason?: string;
  verificationStatus?: "pending" | "checking" | "valid" | "invalid" | "warning";
  verificationMessage?: string;
}

export default function AILeadFinder() {
  const { toast } = useToast();
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [selectedRecommendations, setSelectedRecommendations] = useState<Set<string>>(new Set());
  const [odooFilter, setOdooFilter] = useState<"all" | "not-in-odoo">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [customPrompt, setCustomPrompt] = useState<string>("");
  const [keywordInput, setKeywordInput] = useState("");
  const [previewLeads, setPreviewLeads] = useState<PreviewLead[]>([]);
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());
  const [isVerifying, setIsVerifying] = useState(false);
  const [lastGenerationParams, setLastGenerationParams] = useState<{
    count: number;
    referenceUrl: string;
    description?: string;
  } | null>(null);

  // Fetch recommendations
  const { data: allRecommendations = [], isLoading, refetch: refetchRecommendations } = useQuery<RecommendationWithCompany[]>({
    queryKey: ["/api/lead-finder/recommendations"],
  });

  // Fetch companies for selection
  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  // Fetch Odoo status
  const { data: odooStatus, refetch: refetchOdooStatus } = useQuery<{
    status: 'connected' | 'error' | 'not_configured';
    message: string;
    configured: boolean;
    database?: string;
    url?: string;
    username?: string;
    error?: string;
  }>({
    queryKey: ["/api/lead-finder/odoo-status"],
  });

  // Fetch Odoo check results for all recommendations
  const { data: odooCheckResults } = useQuery<Record<string, { exists: boolean; message: string }>>({
    queryKey: ["/api/lead-finder/check-odoo-batch", allRecommendations.map(r => r.recommendedDomain)],
    queryFn: async () => {
      if (allRecommendations.length === 0 || odooStatus?.status !== 'connected') {
        return {};
      }
      const domains = allRecommendations.map(r => r.recommendedDomain);
      const res = await apiRequest("POST", "/api/lead-finder/check-odoo-batch", { domains });
      return await res.json();
    },
    enabled: allRecommendations.length > 0 && odooStatus?.status === 'connected',
  });

  // Filter recommendations based on Odoo filter
  const recommendations = odooFilter === "not-in-odoo"
    ? allRecommendations.filter(r => {
        const odooCheck = odooCheckResults?.[r.recommendedDomain];
        return !odooCheck || !odooCheck.exists;
      })
    : allRecommendations;

  // Preview leads (LLM results without saving)
  const previewMutation = useMutation({
    mutationFn: async ({ count, referenceUrl, description }: { count: number; referenceUrl: string; description?: string }) => {
      const res = await apiRequest("POST", "/api/lead-finder/preview", { count, referenceUrl, description });
      return await res.json();
    },
    onSuccess: async (data: any) => {
      if (data.recommendations && Array.isArray(data.recommendations)) {
        const leads: PreviewLead[] = data.recommendations.map((rec: any) => ({
          name: rec.name,
          domain: rec.domain,
          industry: rec.industry,
          companySize: rec.companySize,
          location: rec.location,
          matchScore: rec.matchScore,
          matchingAttributes: rec.matchingAttributes,
          reason: rec.reason,
          verificationStatus: "pending" as const,
          odooCheck: rec.odooCheck
        }));
        setPreviewLeads(leads);
        // Select all leads by default
        setSelectedLeads(new Set(leads.map(l => l.domain)));
      }
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Preview Leads",
        description: error.message || "An error occurred while generating preview",
        variant: "destructive",
      });
    },
  });

  // Save selected preview leads mutation
  const generateMutation = useMutation({
    mutationFn: async (selectedLeadDomains: string[]) => {
      const leadsToSave = previewLeads.filter(lead => selectedLeadDomains.includes(lead.domain));
      const res = await apiRequest("POST", "/api/lead-finder/save-selected", { leads: leadsToSave });
      return await res.json();
    },
    onSuccess: async (data: any) => {
      // Invalidate and refetch to ensure immediate update
      await queryClient.invalidateQueries({ queryKey: ["/api/lead-finder/recommendations"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/user/me"] });
      await refetchRecommendations();
      
      setPreviewDialogOpen(false);
      setPreviewLeads([]);
      setSelectedLeads(new Set());
      setCustomPrompt("");
      setKeywordInput("");
      
      toast({
        title: "Leads Generated!",
        description: `Found ${data.count} new lead recommendations. Used ${data.creditsUsed} credits.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Generate Leads",
        description: error.message || "An error occurred while generating leads",
        variant: "destructive",
      });
    },
  });

  // Verify all URLs
  const verifyAllUrls = async (leads: PreviewLead[]) => {
    setIsVerifying(true);
    
    for (let i = 0; i < leads.length; i++) {
      const lead = leads[i];
      
      // Update status to checking
      setPreviewLeads(prev => prev.map((l, idx) => 
        idx === i ? { ...l, verificationStatus: "checking" as const } : l
      ));

      try {
        const res = await apiRequest("POST", "/api/lead-finder/verify-url", { 
          domain: lead.domain 
        });
        const result = await res.json();
        
        setPreviewLeads(prev => prev.map((l, idx) => 
          idx === i ? {
            ...l,
            verificationStatus: result.status,
            verificationMessage: result.message
          } : l
        ));
      } catch (error: any) {
        setPreviewLeads(prev => prev.map((l, idx) => 
          idx === i ? {
            ...l,
            verificationStatus: "invalid" as const,
            verificationMessage: error.message || "Verification failed"
          } : l
        ));
      }
    }
    
    setIsVerifying(false);
  };

  // Accept/Reject mutations
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest("PATCH", `/api/lead-finder/recommendations/${id}`, { status });
    },
    onMutate: async ({ id, status }) => {
      // Cancel outgoing queries for instant UI update
      await queryClient.cancelQueries({ queryKey: ["/api/lead-finder/recommendations"] });
      
      // Snapshot previous value for rollback
      const previousRecommendations = queryClient.getQueryData(["/api/lead-finder/recommendations"]);
      
      // Optimistically update the UI
      queryClient.setQueryData(["/api/lead-finder/recommendations"], (old: any) => {
        if (!old) return old;
        return old.map((rec: any) => 
          rec.id === id ? { ...rec, status } : rec
        );
      });
      
      return { previousRecommendations };
    },
    onError: (error: any, variables, context) => {
      // Rollback on error
      if (context?.previousRecommendations) {
        queryClient.setQueryData(["/api/lead-finder/recommendations"], context.previousRecommendations);
      }
      toast({
        title: "Failed to Update",
        description: error.message || "An error occurred while updating the recommendation",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({
        title: "Status Updated",
        description: "Lead recommendation status has been updated.",
      });
    },
    onSettled: () => {
      // Refetch to ensure data consistency
      queryClient.invalidateQueries({ queryKey: ["/api/lead-finder/recommendations"] });
    },
  });

  const acceptLeadMutation = useMutation({
    mutationFn: async ({ id, recommendation }: { id: string; recommendation: RecommendationWithCompany }) => {
      // Create company from recommendation
      const newCompany: any = await apiRequest("POST", "/api/companies", {
        name: recommendation.recommendedCompanyName,
        domain: recommendation.recommendedDomain,
        website: `https://${recommendation.recommendedDomain}`,
        industry: recommendation.industry,
        companySize: recommendation.companySize,
        location: recommendation.location,
        source: 'ai_lead_finder'
      });

      // Update recommendation with new company ID
      await apiRequest("PATCH", `/api/lead-finder/recommendations/${id}`, {
        status: "accepted",
        acceptedAsCompanyId: newCompany.id,
      });

      return newCompany;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/lead-finder/recommendations"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      await refetchRecommendations();
      toast({
        title: "Lead Accepted!",
        description: "Company has been added to your CRM.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Accept Lead",
        description: error.message || "An error occurred while accepting the lead",
        variant: "destructive",
      });
    },
  });

  const deleteRecommendationMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/lead-finder/recommendations/${id}`, {});
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/lead-finder/recommendations"] });
      await refetchRecommendations();
      toast({
        title: "Recommendation Deleted",
        description: "Lead recommendation has been removed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Delete",
        description: error.message || "An error occurred while deleting the recommendation",
        variant: "destructive",
      });
    },
  });

  const clearAllPendingMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", "/api/lead-finder/recommendations/bulk/pending", {});
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/lead-finder/recommendations"] });
      await refetchRecommendations();
      setSelectedRecommendations(new Set());
      toast({
        title: "All Pending Cleared",
        description: "All pending recommendations have been removed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Clear",
        description: error.message || "An error occurred while clearing recommendations",
        variant: "destructive",
      });
    },
  });

  // Bulk accept selected recommendations
  const bulkAcceptMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) {
        const rec = recommendations.find(r => r.id === id);
        if (!rec) continue;
        
        const newCompany: any = await apiRequest("POST", "/api/companies", {
          name: rec.recommendedCompanyName,
          domain: rec.recommendedDomain,
          website: `https://${rec.recommendedDomain}`,
          industry: rec.industry,
          companySize: rec.companySize,
          location: rec.location,
          source: 'ai_lead_finder'
        });

        await apiRequest("PATCH", `/api/lead-finder/recommendations/${id}`, {
          status: "accepted",
          acceptedAsCompanyId: newCompany.id,
        });
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/lead-finder/recommendations"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      await refetchRecommendations();
      setSelectedRecommendations(new Set());
      toast({
        title: "Leads Accepted!",
        description: `${selectedRecommendations.size} companies have been added to your CRM.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Accept Leads",
        description: error.message || "An error occurred while accepting leads",
        variant: "destructive",
      });
    },
  });

  // Bulk reject selected recommendations
  const bulkRejectMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) {
        await apiRequest("PATCH", `/api/lead-finder/recommendations/${id}`, {
          status: "rejected"
        });
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/lead-finder/recommendations"] });
      await refetchRecommendations();
      setSelectedRecommendations(new Set());
      toast({
        title: "Leads Rejected",
        description: `${selectedRecommendations.size} leads have been rejected.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Reject Leads",
        description: error.message || "An error occurred while rejecting leads",
        variant: "destructive",
      });
    },
  });

  // Filter recommendations
  const filteredRecommendations = recommendations.filter((rec) => {
    if (activeFilter === "all") return true;
    return rec.status === activeFilter;
  });

  const pendingCount = recommendations.filter((r) => r.status === "pending").length;
  const acceptedCount = recommendations.filter((r) => r.status === "accepted").length;
  const rejectedCount = recommendations.filter((r) => r.status === "rejected").length;

  const handleGenerate = () => {
    if (!customPrompt.trim()) {
      toast({
        title: "Reference URL Required",
        description: "Please enter a reference company URL",
        variant: "destructive",
      });
      return;
    }

    // Save generation parameters for potential regeneration
    const params = {
      count: 20,
      referenceUrl: customPrompt.trim(),
      description: keywordInput.trim() || undefined
    };
    setLastGenerationParams(params);
    
    // Open preview dialog immediately
    setDialogOpen(false);
    setPreviewDialogOpen(true);
    setPreviewLeads([]); // Clear previous leads
    
    // Start fetching preview
    previewMutation.mutate(params);
  };

  const handleGenerateMore = () => {
    if (!lastGenerationParams) return;
    
    // Clear previous leads and reset verification
    setPreviewLeads([]);
    setIsVerifying(false);
    
    // Generate new batch with same parameters
    previewMutation.mutate(lastGenerationParams);
  };

  const handleVerifyAll = () => {
    verifyAllUrls(previewLeads);
  };

  const toggleLeadSelection = (domain: string) => {
    const newSelected = new Set(selectedLeads);
    if (newSelected.has(domain)) {
      newSelected.delete(domain);
    } else {
      newSelected.add(domain);
    }
    setSelectedLeads(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedLeads.size === previewLeads.length) {
      setSelectedLeads(new Set());
    } else {
      setSelectedLeads(new Set(previewLeads.map(l => l.domain)));
    }
  };

  const handleConfirmGeneration = () => {
    if (selectedLeads.size === 0) return;
    generateMutation.mutate(Array.from(selectedLeads));
  };

  // Recommendation selection helpers
  const toggleRecommendationSelection = (id: string) => {
    const newSelected = new Set(selectedRecommendations);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedRecommendations(newSelected);
  };

  const toggleSelectAllRecommendations = () => {
    if (selectedRecommendations.size === filteredRecommendations.length) {
      setSelectedRecommendations(new Set());
    } else {
      setSelectedRecommendations(new Set(filteredRecommendations.map(r => r.id)));
    }
  };

  const handleBulkAccept = () => {
    if (selectedRecommendations.size === 0) return;
    bulkAcceptMutation.mutate(Array.from(selectedRecommendations));
  };

  const handleBulkReject = () => {
    if (selectedRecommendations.size === 0) return;
    bulkRejectMutation.mutate(Array.from(selectedRecommendations));
  };

  return (
    <>
      <Helmet>
        <title>AI Lead Finder | EasyLeadFlow</title>
        <meta name="description" content="AI-powered lead recommendations based on your existing companies" />
      </Helmet>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between pb-6 border-b">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">AI Lead Finder</h1>
            {!isLoading && recommendations.length > 0 && (
              <p className="text-sm text-muted-foreground mt-1">
                {recommendations.length} recommendations found
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {pendingCount > 0 && (
              <Button
                data-testid="button-clear-all"
                variant="outline"
                size="lg"
                onClick={() => clearAllPendingMutation.mutate()}
                disabled={clearAllPendingMutation.isPending}
                className="gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Clear All Pending ({pendingCount})
              </Button>
            )}
            <Button
              data-testid="button-generate-leads"
              size="lg"
              onClick={() => setDialogOpen(true)}
              disabled={generateMutation.isPending}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Generate New Leads
              <span className="text-xs opacity-80 ml-1">(5 credits)</span>
            </Button>
          </div>
        </div>

        {/* Odoo Integration Status */}
        {odooStatus && (
          <div className="mt-4 p-4 border rounded-lg bg-muted/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${
                  odooStatus.status === 'connected' 
                    ? 'bg-green-100 text-green-700' 
                    : odooStatus.status === 'error'
                    ? 'bg-red-100 text-red-700'
                    : odooStatus.status === 'disabled'
                    ? 'bg-gray-100 text-gray-500'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {odooStatus.status === 'connected' ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : odooStatus.status === 'error' ? (
                    <XCircle className="h-5 w-5" />
                  ) : odooStatus.status === 'disabled' ? (
                    <Settings className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">Odoo Integration</span>
                    <Badge variant={
                      odooStatus.status === 'connected' 
                        ? 'default' 
                        : odooStatus.status === 'error' 
                        ? 'destructive' 
                        : odooStatus.status === 'disabled'
                        ? 'outline'
                        : 'secondary'
                    }>
                      {odooStatus.status === 'connected' 
                        ? 'Connected' 
                        : odooStatus.status === 'error' 
                        ? 'Error' 
                        : odooStatus.status === 'disabled'
                        ? 'Disabled'
                        : 'Not Configured'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {odooStatus.message}
                  </p>
                  {odooStatus.status === 'connected' && odooStatus.database && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Database: {odooStatus.database} | User: {odooStatus.username}
                    </p>
                  )}
                  {odooStatus.status === 'error' && odooStatus.error && (
                    <p className="text-xs text-red-600 mt-1">
                      Error: {odooStatus.error}
                    </p>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetchOdooStatus()}
                data-testid="button-refresh-odoo-status"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Filter Pills and View Toggle */}
        <div className="flex items-center justify-between py-6">
          <div className="flex gap-3">
            <button
              data-testid="filter-all"
              onClick={() => setActiveFilter("all")}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                activeFilter === "all"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-background text-foreground hover:bg-accent"
              }`}
            >
              All Leads
            </button>
          <button
            data-testid="filter-pending"
            onClick={() => setActiveFilter("pending")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              activeFilter === "pending"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-background text-foreground hover:bg-accent"
            }`}
          >
            Pending Review {pendingCount > 0 && `(${pendingCount})`}
          </button>
          <button
            data-testid="filter-accepted"
            onClick={() => setActiveFilter("accepted")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              activeFilter === "accepted"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-background text-foreground hover:bg-accent"
            }`}
          >
            Accepted {acceptedCount > 0 && `(${acceptedCount})`}
          </button>
            <button
              data-testid="filter-rejected"
              onClick={() => setActiveFilter("rejected")}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                activeFilter === "rejected"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-background text-foreground hover:bg-accent"
              }`}
            >
              Rejected {rejectedCount > 0 && `(${rejectedCount})`}
            </button>
          </div>

          {/* View Toggle */}
          <div className="flex gap-2">
            <Button
              variant={viewMode === "cards" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("cards")}
              data-testid="button-view-cards"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "table" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("table")}
              data-testid="button-view-table"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Bulk Actions */}
        {viewMode === "table" && selectedRecommendations.size > 0 && (
          <div className="flex items-center gap-2 mb-4 p-3 border rounded-lg bg-muted/30">
            <span className="text-sm font-medium">{selectedRecommendations.size} selected</span>
            <div className="flex gap-2 ml-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkAccept}
                disabled={bulkAcceptMutation.isPending}
                data-testid="button-bulk-accept"
                className="gap-1"
              >
                <ThumbsUp className="h-4 w-4" />
                Accept Selected
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkReject}
                disabled={bulkRejectMutation.isPending}
                data-testid="button-bulk-reject"
                className="gap-1"
              >
                <ThumbsDown className="h-4 w-4" />
                Reject Selected
              </Button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-6 animate-pulse">
                <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-muted rounded w-1/2 mb-4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded"></div>
                  <div className="h-4 bg-muted rounded"></div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredRecommendations.length === 0 && (
          <div className="text-center py-16">
            <Building2 className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              {recommendations.length === 0 ? "No AI Recommendations Yet" : "No Leads Found"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {recommendations.length === 0
                ? "Generate AI-powered lead recommendations based on your existing companies."
                : `No ${activeFilter} leads found. Try a different filter.`}
            </p>
            {recommendations.length === 0 && (
              <Button
                data-testid="button-generate-first"
                className="mt-6 gap-2"
                onClick={() => setDialogOpen(true)}
                disabled={generateMutation.isPending}
              >
                <Sparkles className="h-4 w-4" />
                Generate Your First Leads
              </Button>
            )}
          </div>
        )}

        {/* Recommendations Grid/Table */}
        {!isLoading && filteredRecommendations.length > 0 && (
          <>
            {/* Card View */}
            {viewMode === "cards" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRecommendations.map((recommendation) => (
              <Card
                key={recommendation.id}
                data-testid={`card-recommendation-${recommendation.id}`}
                className={`p-6 hover:shadow-md transition-all relative ${
                  recommendation.status === "rejected" ? "opacity-60" : ""
                }`}
              >
                {/* Delete Button */}
                <button
                  onClick={() => deleteRecommendationMutation.mutate(recommendation.id)}
                  disabled={deleteRecommendationMutation.isPending}
                  className="absolute top-2 right-2 p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors z-10"
                  data-testid={`button-delete-${recommendation.id}`}
                  title="Delete recommendation"
                >
                  <Trash2 className="h-4 w-4" />
                </button>

                {/* Status Badge */}
                {recommendation.status === "accepted" && (
                  <Badge className="absolute top-4 right-12 bg-green-100 text-green-700 border-green-200">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Accepted
                  </Badge>
                )}
                {recommendation.status === "rejected" && (
                  <Badge className="absolute top-4 right-12 bg-red-100 text-red-700 border-red-200">
                    <XCircle className="h-3 w-3 mr-1" />
                    Rejected
                  </Badge>
                )}

                {/* Match Score */}
                <div className="absolute top-4 right-12">
                  {recommendation.status === "pending" && (
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">
                        {recommendation.matchScore}%
                      </div>
                      <div className="text-xs text-muted-foreground">Match</div>
                    </div>
                  )}
                </div>

                {/* Card Header */}
                <div className="pr-16">
                  <h3 className="text-base font-semibold text-foreground mb-1">
                    {recommendation.recommendedCompanyName}
                  </h3>
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://${recommendation.recommendedDomain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline font-mono inline-flex items-center gap-1"
                      data-testid={`link-domain-${recommendation.id}`}
                    >
                      {recommendation.recommendedDomain}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {/* Verification Badge */}
                    {recommendation.verificationDetails && 
                     typeof recommendation.verificationDetails === 'object' && 
                     'confidence' in recommendation.verificationDetails && 
                     (recommendation.verificationDetails as any).confidence >= 60 && (
                      <Badge 
                        variant="outline" 
                        className="bg-green-50 text-green-700 border-green-200 px-2 py-0 text-xs"
                        data-testid={`badge-verified-${recommendation.id}`}
                      >
                        <ShieldCheck className="h-3 w-3 mr-1" />
                        Verified {(recommendation.verificationDetails as any).confidence}%
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Data Grid */}
                <div className="grid grid-cols-2 gap-3 pt-4 pb-4">
                  {recommendation.industry && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Industry</div>
                      <div className="text-sm text-foreground">{recommendation.industry}</div>
                    </div>
                  )}
                  {recommendation.companySize && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Size</div>
                      <div className="text-sm text-foreground">{recommendation.companySize}</div>
                    </div>
                  )}
                  {recommendation.location && (
                    <div className="col-span-2">
                      <div className="text-xs text-muted-foreground font-medium">Location</div>
                      <div className="text-sm text-foreground">{recommendation.location}</div>
                    </div>
                  )}
                </div>

                {/* Matching Attributes & Keywords */}
                {recommendation.matchingAttributes && Array.isArray(recommendation.matchingAttributes) && recommendation.matchingAttributes.length > 0 && (
                  <div className="pt-4 pb-4 border-t">
                    <div className="text-xs font-semibold text-foreground uppercase tracking-wide mb-2">
                      Why This Match
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(recommendation.matchingAttributes as string[]).map((attr, idx) => {
                        // Check if this is a keyword (starts with "keyword:" or contains keyword indicator)
                        const isKeyword = typeof attr === 'string' && 
                          (attr.toLowerCase().includes('keyword:') || 
                           attr.toLowerCase().startsWith('kw:'));
                        
                        return (
                          <Badge
                            key={idx}
                            variant="outline"
                            className={`px-3 py-1 text-xs ${
                              isKeyword 
                                ? "bg-purple-50 text-purple-700 border-purple-200" 
                                : "bg-blue-50 text-blue-700 border-blue-200"
                            }`}
                            data-testid={`badge-attribute-${idx}`}
                          >
                            {isKeyword && <Tag className="h-3 w-3 mr-1 inline" />}
                            ✓ {attr.replace(/^(keyword:|kw:)\s*/i, '')}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* AI Explanation */}
                {recommendation.llmReasoning && (
                  <div className="pt-4 mt-4 border-t bg-muted/30 -mx-6 px-6 -mb-6 pb-6 rounded-b-xl">
                    <div className="text-xs font-semibold text-foreground uppercase tracking-wide mb-2">
                      AI Analysis
                    </div>
                    <p className="text-sm text-foreground leading-relaxed line-clamp-3">
                      {recommendation.llmReasoning}
                    </p>
                  </div>
                )}

                {/* Action Buttons - Only show for pending */}
                {recommendation.status === "pending" && (
                  <div className="flex gap-3 pt-4 mt-4 border-t">
                    <Button
                      data-testid={`button-accept-${recommendation.id}`}
                      className="flex-1 gap-2"
                      onClick={() => acceptLeadMutation.mutate({ id: recommendation.id, recommendation })}
                      disabled={acceptLeadMutation.isPending || updateStatusMutation.isPending}
                    >
                      <ThumbsUp className="h-4 w-4" />
                      Accept
                    </Button>
                    <Button
                      data-testid={`button-reject-${recommendation.id}`}
                      variant="outline"
                      className="flex-1 gap-2"
                      onClick={() => updateStatusMutation.mutate({ id: recommendation.id, status: "rejected" })}
                      disabled={acceptLeadMutation.isPending || updateStatusMutation.isPending}
                    >
                      <ThumbsDown className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                )}
              </Card>
                ))}
              </div>
            )}

            {/* Table View */}
            {viewMode === "table" && (
              <div className="space-y-4">
                <Tabs value={odooFilter} onValueChange={(value) => setOdooFilter(value as "all" | "not-in-odoo")}>
                  <TabsList>
                    <TabsTrigger value="all" data-testid="tab-all-recommendations">
                      All
                    </TabsTrigger>
                    <TabsTrigger value="not-in-odoo" data-testid="tab-not-in-odoo-recommendations">
                      Not in Odoo
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="border rounded-lg overflow-hidden">
                  <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">
                        <Checkbox
                          checked={selectedRecommendations.size === filteredRecommendations.length && filteredRecommendations.length > 0}
                          onCheckedChange={toggleSelectAllRecommendations}
                          data-testid="checkbox-select-all-recommendations"
                        />
                      </TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Domain</TableHead>
                      <TableHead>Industry</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead className="text-center">Match</TableHead>
                      <TableHead>Odoo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRecommendations.map((rec) => (
                      <TableRow key={rec.id} data-testid={`table-row-${rec.id}`}>
                        <TableCell>
                          <Checkbox
                            checked={selectedRecommendations.has(rec.id)}
                            onCheckedChange={() => toggleRecommendationSelection(rec.id)}
                            data-testid={`checkbox-rec-${rec.id}`}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{rec.recommendedCompanyName}</TableCell>
                        <TableCell>
                          <a
                            href={`https://${rec.recommendedDomain}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline inline-flex items-center gap-1"
                          >
                            {rec.recommendedDomain}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </TableCell>
                        <TableCell className="text-sm">{rec.industry || "—"}</TableCell>
                        <TableCell className="text-sm">{rec.companySize || "—"}</TableCell>
                        <TableCell className="text-sm">{rec.location || "—"}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{rec.matchScore}%</Badge>
                        </TableCell>
                        <TableCell>
                          {odooCheckResults?.[rec.recommendedDomain] ? (
                            odooCheckResults[rec.recommendedDomain].exists ? (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Exists
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">
                                <XCircle className="h-3 w-3 mr-1" />
                                New
                              </Badge>
                            )
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground">
                              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                              Checking...
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {rec.status === "pending" && <Badge variant="outline">Pending</Badge>}
                          {rec.status === "accepted" && (
                            <Badge className="bg-green-100 text-green-700 border-green-200">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Accepted
                            </Badge>
                          )}
                          {rec.status === "rejected" && (
                            <Badge className="bg-red-100 text-red-700 border-red-200">
                              <XCircle className="h-3 w-3 mr-1" />
                              Rejected
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {rec.status === "pending" && (
                            <div className="flex gap-1 justify-end">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => acceptLeadMutation.mutate({ id: rec.id, recommendation: rec })}
                                disabled={acceptLeadMutation.isPending}
                                data-testid={`button-accept-table-${rec.id}`}
                              >
                                <ThumbsUp className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateStatusMutation.mutate({ id: rec.id, status: "rejected" })}
                                disabled={updateStatusMutation.isPending}
                                data-testid={`button-reject-table-${rec.id}`}
                              >
                                <ThumbsDown className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteRecommendationMutation.mutate(rec.id)}
                                disabled={deleteRecommendationMutation.isPending}
                                data-testid={`button-delete-table-${rec.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
            )}
          </>
        )}

        {/* Generate Leads Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl h-[85vh] flex flex-col">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle>Find Similar Companies</DialogTitle>
              <DialogDescription>
                Enter a reference company URL and the AI will find similar companies based on business nature and characteristics.
              </DialogDescription>
            </DialogHeader>

            <ScrollArea className="flex-1 overflow-auto pr-4 -mr-4">
              <div className="space-y-6 py-2 pr-4">
              {/* Reference Company URL */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Reference Company URL</Label>
                <p className="text-xs text-muted-foreground">
                  Enter the website URL of a company similar to what you're looking for. The AI will analyze it and find similar companies.
                </p>
                <Input
                  data-testid="input-reference-url"
                  placeholder="https://example.com"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  type="url"
                />
              </div>

              {/* Optional Description */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Business Description (Optional)</Label>
                <p className="text-xs text-muted-foreground">
                  Optionally describe the business nature or specific aspects you want to match.
                </p>
                <Textarea
                  data-testid="textarea-description"
                  placeholder="e.g., Focus on B2B SaaS in HR tech space, employee engagement tools..."
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  className="min-h-[100px] resize-none"
                />
              </div>
              </div>
            </ScrollArea>

            <DialogFooter className="flex-shrink-0 mt-4 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
                data-testid="button-cancel-generate"
              >
                Cancel
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={previewMutation.isPending}
                data-testid="button-confirm-generate"
              >
                {previewMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Generating Preview...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Preview Leads
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Preview Leads Dialog */}
        <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
          <DialogContent className="max-w-6xl h-[85vh] flex flex-col">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Preview Generated Leads
              </DialogTitle>
              <DialogDescription>
                Review the AI-generated leads and their URL verification status before finalizing.
              </DialogDescription>
            </DialogHeader>

            <ScrollArea className="flex-1 overflow-auto">
              {previewMutation.isPending && previewLeads.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-20">
                  <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Generating Leads...</h3>
                  <p className="text-sm text-muted-foreground">AI is analyzing and finding matching companies</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">
                        <Checkbox
                          checked={selectedLeads.size === previewLeads.length && previewLeads.length > 0}
                          onCheckedChange={toggleSelectAll}
                          data-testid="checkbox-select-all"
                        />
                      </TableHead>
                      <TableHead className="w-[200px]">Company Name</TableHead>
                      <TableHead className="w-[180px]">Domain</TableHead>
                      <TableHead className="w-[140px]">Industry</TableHead>
                      <TableHead className="w-[120px]">Size</TableHead>
                      <TableHead className="w-[150px]">Location</TableHead>
                      <TableHead className="w-[80px] text-center">Match</TableHead>
                      <TableHead className="w-[100px]">Odoo</TableHead>
                      <TableHead className="w-[150px]">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewLeads.map((lead, idx) => (
                    <TableRow key={idx} data-testid={`preview-row-${idx}`}>
                      <TableCell>
                        <Checkbox
                          checked={selectedLeads.has(lead.domain)}
                          onCheckedChange={() => toggleLeadSelection(lead.domain)}
                          data-testid={`checkbox-lead-${idx}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{lead.name}</TableCell>
                      <TableCell>
                        <a
                          href={`https://${lead.domain}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1 text-sm"
                        >
                          <Globe className="h-3 w-3" />
                          {lead.domain}
                        </a>
                      </TableCell>
                      <TableCell className="text-sm">{lead.industry || "—"}</TableCell>
                      <TableCell className="text-sm">{lead.companySize || "—"}</TableCell>
                      <TableCell className="text-sm">{lead.location || "—"}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="font-semibold">
                          {lead.matchScore}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {(lead as any).odooCheck?.existsInOdoo ? (
                          <Badge className="gap-1 bg-blue-100 text-blue-700 border-blue-200" title={(lead as any).odooCheck?.partnerName || 'Exists in Odoo'}>
                            <CheckCircle className="h-3 w-3" />
                            Exists
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1 text-muted-foreground">
                            <XCircle className="h-3 w-3" />
                            New
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {lead.verificationStatus === "checking" && (
                          <Badge variant="outline" className="gap-1">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Checking...
                          </Badge>
                        )}
                        {lead.verificationStatus === "valid" && (
                          <Badge className="gap-1 bg-green-100 text-green-700 border-green-200">
                            <CheckCircle className="h-3 w-3" />
                            Valid
                          </Badge>
                        )}
                        {lead.verificationStatus === "warning" && (
                          <Badge variant="outline" className="gap-1 bg-yellow-100 text-yellow-700 border-yellow-200">
                            <AlertTriangle className="h-3 w-3" />
                            Warning
                          </Badge>
                        )}
                        {lead.verificationStatus === "invalid" && (
                          <Badge variant="outline" className="gap-1 bg-red-100 text-red-700 border-red-200">
                            <XCircle className="h-3 w-3" />
                            Invalid
                          </Badge>
                        )}
                        {lead.verificationStatus === "pending" && (
                          <Badge variant="outline">Pending</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {/* Verification messages summary */}
              {!previewMutation.isPending && previewLeads.some(l => l.verificationMessage) && (
                <div className="mt-6 p-4 border rounded-lg bg-muted/30">
                  <h4 className="font-semibold mb-2 text-sm">Verification Details</h4>
                  <div className="space-y-1 text-xs">
                    {previewLeads.filter(l => l.verificationMessage).map((lead, idx) => (
                      <div key={idx} className="flex gap-2">
                        <span className="font-mono text-muted-foreground">{lead.domain}:</span>
                        <span>{lead.verificationMessage}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ScrollArea>

            <DialogFooter className="flex-shrink-0 mt-4 pt-4 border-t">
              <div className="flex items-center justify-between w-full">
                <div className="text-sm text-muted-foreground">
                  {isVerifying && (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verifying URLs...
                    </span>
                  )}
                  {!isVerifying && previewLeads.length > 0 && (
                    <span>
                      {selectedLeads.size} selected • {" "}
                      {previewLeads.filter(l => l.verificationStatus === "valid").length} valid, {" "}
                      {previewLeads.filter(l => l.verificationStatus === "warning").length} warnings, {" "}
                      {previewLeads.filter(l => l.verificationStatus === "invalid").length} invalid
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPreviewDialogOpen(false)}
                    disabled={generateMutation.isPending || previewMutation.isPending}
                    data-testid="button-cancel-preview"
                  >
                    Cancel
                  </Button>
                  {previewLeads.length > 0 && !isVerifying && previewLeads.every(l => l.verificationStatus === "pending") && (
                    <Button
                      variant="outline"
                      onClick={handleVerifyAll}
                      disabled={previewMutation.isPending}
                      data-testid="button-verify-all"
                    >
                      <ShieldCheck className="h-4 w-4 mr-2" />
                      Verify URLs
                    </Button>
                  )}
                  {!previewMutation.isPending && previewLeads.length > 0 && (
                    <Button
                      variant="outline"
                      onClick={handleGenerateMore}
                      disabled={generateMutation.isPending || isVerifying || previewMutation.isPending}
                      data-testid="button-generate-more"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Generate More
                    </Button>
                  )}
                  <Button
                    onClick={handleConfirmGeneration}
                    disabled={generateMutation.isPending || isVerifying || previewMutation.isPending || selectedLeads.size === 0}
                    data-testid="button-confirm-preview"
                  >
                    {generateMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Saving Leads...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Confirm & Save {selectedLeads.size > 0 ? `(${selectedLeads.size}) ` : ''}(5 credits)
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
