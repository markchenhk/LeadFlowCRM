import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Plus, Loader2 } from "lucide-react";
import type { Company } from "@shared/schema";

interface URLInputProps {
  onStartCrawl: (url: string, companyId: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

export default function URLInput({ onStartCrawl, isLoading, disabled = false }: URLInputProps) {
  const [url, setUrl] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [newCompanyName, setNewCompanyName] = useState("");
  const [showNewCompany, setShowNewCompany] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: companies } = useQuery({
    queryKey: ["/api/companies"],
  });

  const createCompanyMutation = useMutation({
    mutationFn: async (companyData: { name: string; domain: string; website: string }) => {
      const response = await apiRequest("POST", "/api/companies", companyData);
      return response.json();
    },
    onSuccess: (newCompany: Company) => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      setSelectedCompanyId(newCompany.id);
      setShowNewCompany(false);
      setNewCompanyName("");
      toast({
        title: "Company Added",
        description: `${newCompany.name} has been added to your CRM.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add company. Please try again.",
        variant: "destructive",
      });
    },
  });

  const extractDomainFromUrl = (url: string) => {
    try {
      const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return '';
    }
  };

  const handleCreateCompany = () => {
    if (!newCompanyName.trim() || !url.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both company name and website URL.",
        variant: "destructive",
      });
      return;
    }

    const domain = extractDomainFromUrl(url);
    if (!domain) {
      toast({
        title: "Invalid URL",
        description: "Please provide a valid website URL.",
        variant: "destructive",
      });
      return;
    }

    createCompanyMutation.mutate({
      name: newCompanyName.trim(),
      domain,
      website: url.startsWith('http') ? url : `https://${url}`,
    });
  };

  const handleStartCrawl = () => {
    if (!url.trim()) {
      toast({
        title: "URL Required",
        description: "Please enter a website URL to crawl.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedCompanyId && !showNewCompany) {
      toast({
        title: "Company Required",
        description: "Please select a company or create a new one.",
        variant: "destructive",
      });
      return;
    }

    if (showNewCompany) {
      handleCreateCompany();
      return;
    }

    onStartCrawl(url, selectedCompanyId);
  };

  return (
    <Card className="mb-6">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="website-url">Company Website URL</Label>
              <Input
                id="website-url"
                type="url"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                data-testid="input-website-url"
              />
            </div>
            
            <div>
              <Label htmlFor="company-select">Select Company</Label>
              <div className="flex space-x-2">
                <Select
                  value={showNewCompany ? "new" : selectedCompanyId}
                  onValueChange={(value) => {
                    if (value === "new") {
                      setShowNewCompany(true);
                      setSelectedCompanyId("");
                    } else {
                      setShowNewCompany(false);
                      setSelectedCompanyId(value);
                    }
                  }}
                >
                  <SelectTrigger data-testid="select-company">
                    <SelectValue placeholder="Choose company" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">+ Create New Company</SelectItem>
                    {(companies as Company[] || []).map((company: Company) => (
                      <SelectItem key={company.id} value={company.id}>
                        {company.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {showNewCompany && (
            <div>
              <Label htmlFor="new-company-name">New Company Name</Label>
              <Input
                id="new-company-name"
                placeholder="Enter company name"
                value={newCompanyName}
                onChange={(e) => setNewCompanyName(e.target.value)}
                data-testid="input-new-company-name"
              />
            </div>
          )}

          <Button 
            onClick={handleStartCrawl}
            disabled={disabled || isLoading || createCompanyMutation.isPending}
            className="w-full md:w-auto"
            data-testid="button-start-crawling"
          >
            {isLoading || createCompanyMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Search className="mr-2 h-4 w-4" />
            )}
            {createCompanyMutation.isPending ? "Creating Company..." : "Start Crawling"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
