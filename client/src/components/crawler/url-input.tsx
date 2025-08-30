import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Search, Loader2 } from "lucide-react";

interface URLInputProps {
  onStartCrawl: (companyInput: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

export default function URLInput({ onStartCrawl, isLoading, disabled = false }: URLInputProps) {
  const [companyInput, setCompanyInput] = useState("");
  const { toast } = useToast();

  const handleStartCrawl = () => {
    if (!companyInput.trim()) {
      toast({
        title: "Company Information Required",
        description: "Please enter a company website URL or company name.",
        variant: "destructive",
      });
      return;
    }

    onStartCrawl(companyInput.trim());
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="company-input">Company Website URL or Company Name</Label>
        <Input
          id="company-input"
          placeholder="e.g., https://example.com or Company Name"
          value={companyInput}
          onChange={(e) => setCompanyInput(e.target.value)}
          data-testid="input-company-search"
        />
        <p className="text-sm text-muted-foreground mt-1">
          Enter either a company website URL (like https://google.com) or a company name (like Google)
        </p>
      </div>

      <Button 
        onClick={handleStartCrawl}
        disabled={disabled || isLoading}
        className="w-full md:w-auto"
        data-testid="button-start-company-search"
      >
        {isLoading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Search className="mr-2 h-4 w-4" />
        )}
        Search Company Contacts
      </Button>
    </div>
  );
}
