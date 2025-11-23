import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCompanySchema } from "@shared/schema";
import { Plus, Building, Globe, Users, Calendar, MoreHorizontal, Trash2, MapPin, User, Mail, Edit, Settings, LayoutGrid, List, RefreshCw, CheckCircle, XCircle, Loader2, Upload } from "lucide-react";
import type { Company, InsertCompany } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { z } from "zod";

// Location options based on the domain mapping logic
const LOCATION_OPTIONS = [
  { value: "Hong Kong", label: "Hong Kong" },
  { value: "China", label: "China" },
  { value: "Japan", label: "Japan" },
  { value: "South Korea", label: "South Korea" },
  { value: "Singapore", label: "Singapore" },
  { value: "Taiwan", label: "Taiwan" },
  { value: "Australia", label: "Australia" },
  { value: "New Zealand", label: "New Zealand" },
  { value: "United Kingdom", label: "United Kingdom" },
  { value: "Germany", label: "Germany" },
  { value: "France", label: "France" },
  { value: "Italy", label: "Italy" },
  { value: "Spain", label: "Spain" },
  { value: "Canada", label: "Canada" },
  { value: "United States", label: "United States" },
];

// Extended form schema to include contact email
const manualCompanySchema = insertCompanySchema.extend({
  contactEmail: z.string().email("Invalid email address").optional().or(z.literal("")),
});

type ManualCompanyFormData = z.infer<typeof manualCompanySchema>;

export default function Companies() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<Set<string>>(new Set());
  const [odooFilter, setOdooFilter] = useState<"all" | "not-in-odoo">("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: allCompanies, isLoading } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const companies = odooFilter === "not-in-odoo" 
    ? allCompanies?.filter(c => c.odooStatus === 'new')
    : allCompanies;

  const form = useForm<ManualCompanyFormData>({
    resolver: zodResolver(manualCompanySchema),
    defaultValues: {
      name: "",
      domain: "",
      website: "",
      description: "",
      industry: "",
      size: "",
      location: "",
      contactEmail: "",
    },
  });

  const editForm = useForm<ManualCompanyFormData>({
    resolver: zodResolver(manualCompanySchema),
    defaultValues: {
      name: "",
      domain: "",
      website: "",
      description: "",
      industry: "",
      size: "",
      location: "",
      contactEmail: "",
    },
  });

  const createCompanyMutation = useMutation({
    mutationFn: async (data: ManualCompanyFormData) => {
      const { contactEmail, ...companyData } = data;
      const response = await apiRequest("POST", "/api/companies", {
        ...companyData,
        contactEmail: contactEmail || undefined
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      setDialogOpen(false);
      form.reset();
      toast({
        title: "Company Added",
        description: "New company has been added to your CRM.",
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

  const updateCompanyMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ManualCompanyFormData }) => {
      const { contactEmail, ...companyData } = data;
      const response = await apiRequest("PUT", `/api/companies/${id}`, companyData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      setEditDialogOpen(false);
      setEditingCompany(null);
      editForm.reset();
      toast({
        title: "Company Updated",
        description: "Company information has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update company. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteCompanyMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/companies/${id}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete company');
      }
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Company Deleted",
        description: "Company has been removed from your CRM.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Cannot Delete Company",
        description: error.message || "Failed to delete company.",
        variant: "destructive",
      });
    },
  });

  const enrichLocationsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/companies/enrich-locations");
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to enrich locations');
      }
      const data = await response.json();
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({
        title: "Locations Updated",
        description: `Added location data to ${data.enrichedCount} companies based on their domains.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to enrich company locations.",
        variant: "destructive",
      });
    },
  });

  const checkOdooStatusMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/companies/check-odoo", {});
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({
        title: "Odoo Status Updated",
        description: `Checked ${data.checked} companies against your Odoo database.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to check Odoo status.",
        variant: "destructive",
      });
    },
  });

  const discoverEmailMutation = useMutation({
    mutationFn: async (companyId: string) => {
      const response = await apiRequest("POST", `/api/companies/${companyId}/discover-email`, {});
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({
        title: "Email Discovered",
        description: `Found: ${data.email}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to discover company email.",
        variant: "destructive",
      });
    },
  });

  const importToOdooMutation = useMutation({
    mutationFn: async (companyIds: string[]) => {
      const response = await apiRequest("POST", "/api/companies/import-to-odoo", { companyIds });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      setSelectedCompanyIds(new Set());
      toast({
        title: "Import Complete",
        description: `Successfully imported ${data.created} companies to Odoo. ${data.failed > 0 ? `${data.failed} failed.` : ''}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to import companies to Odoo.",
        variant: "destructive",
      });
    },
  });

  const handleSelectAll = () => {
    if (!companies) return;
    
    if (selectedCompanyIds.size === companies.length) {
      setSelectedCompanyIds(new Set());
    } else {
      setSelectedCompanyIds(new Set(companies.map(c => c.id)));
    }
  };

  const handleSelectCompany = (companyId: string) => {
    const newSelected = new Set(selectedCompanyIds);
    if (newSelected.has(companyId)) {
      newSelected.delete(companyId);
    } else {
      newSelected.add(companyId);
    }
    setSelectedCompanyIds(newSelected);
  };

  const handleImportSelected = () => {
    if (selectedCompanyIds.size === 0) {
      toast({
        title: "No Selection",
        description: "Please select companies to import.",
        variant: "destructive",
      });
      return;
    }

    importToOdooMutation.mutate(Array.from(selectedCompanyIds));
  };

  const onSubmit = (data: ManualCompanyFormData) => {
    createCompanyMutation.mutate(data);
  };

  const onEditSubmit = (data: ManualCompanyFormData) => {
    if (editingCompany) {
      updateCompanyMutation.mutate({ id: editingCompany.id, data });
    }
  };

  const handleEditCompany = (company: Company) => {
    setEditingCompany(company);
    editForm.reset({
      name: company.name || "",
      domain: company.domain || "",
      website: company.website || "",
      description: company.description || "",
      industry: company.industry || "",
      size: company.size || "",
      location: company.location || "",
      contactEmail: "",
    });
    setEditDialogOpen(true);
  };

  const extractDomainFromWebsite = (website: string) => {
    try {
      const url = new URL(website.startsWith('http') ? website : `https://${website}`);
      return url.hostname.replace('www.', '');
    } catch {
      return '';
    }
  };

  // Group companies by country/location
  const groupedCompanies = companies?.reduce((groups, company) => {
    const country = company.location || 'Unknown Location';
    if (!groups[country]) {
      groups[country] = [];
    }
    groups[country].push(company);
    return groups;
  }, {} as Record<string, Company[]>) || {};

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Companies</h2>
            <p className="text-muted-foreground">Manage your company database</p>
          </div>
          <div className="flex gap-2">
            <div className="flex items-center border rounded-md">
              <Button
                variant={viewMode === "cards" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("cards")}
                className="rounded-r-none"
                data-testid="button-view-cards"
              >
                <LayoutGrid size={16} />
              </Button>
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="rounded-l-none"
                data-testid="button-view-table"
              >
                <List size={16} />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => checkOdooStatusMutation.mutate()}
              disabled={checkOdooStatusMutation.isPending}
              data-testid="button-check-odoo"
            >
              {checkOdooStatusMutation.isPending ? (
                <Loader2 size={16} className="mr-2 animate-spin" />
              ) : (
                <RefreshCw size={16} className="mr-2" />
              )}
              Check Odoo
            </Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-company">
                  <Plus size={16} className="mr-2" />
                  Add Company
                </Button>
              </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Company</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Acme Corp" 
                            {...field} 
                            data-testid="input-company-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="https://acme.com" 
                            {...field}
                            onChange={(e) => {
                              field.onChange(e);
                              const domain = extractDomainFromWebsite(e.target.value);
                              form.setValue("domain", domain);
                            }}
                            data-testid="input-company-website"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="industry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Industry (Optional)</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Technology" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-company-industry"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Brief company description" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-company-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location (Optional)</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-company-location">
                              <SelectValue placeholder="Select location" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {LOCATION_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="contactEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Email (Optional)</FormLabel>
                        <FormControl>
                          <Input 
                            type="email"
                            placeholder="contact@company.com" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-contact-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end space-x-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setDialogOpen(false)}
                      data-testid="button-cancel-company"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createCompanyMutation.isPending}
                      data-testid="button-save-company"
                    >
                      {createCompanyMutation.isPending ? "Saving..." : "Save Company"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          </div>
        </div>
      </header>

      {/* Edit Company Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Company Information</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Acme Corp" 
                        {...field} 
                        data-testid="input-edit-company-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="https://acme.com" 
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          const domain = extractDomainFromWebsite(e.target.value);
                          editForm.setValue("domain", domain);
                        }}
                        data-testid="input-edit-company-website"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Technology" 
                        {...field}
                        value={field.value || ""}
                        data-testid="input-edit-company-industry"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Brief company description" 
                        {...field}
                        value={field.value || ""}
                        data-testid="input-edit-company-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-company-location">
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LOCATION_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditDialogOpen(false)}
                  data-testid="button-cancel-edit-company"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateCompanyMutation.isPending}
                  data-testid="button-save-edit-company"
                >
                  {updateCompanyMutation.isPending ? "Updating..." : "Update Company"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading companies...
          </div>
        ) : companies?.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Building className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No companies found</h3>
              <p className="text-muted-foreground mb-4">
                Add your first company to start managing contacts.
              </p>
              <Button onClick={() => setDialogOpen(true)} data-testid="button-add-first-company">
                <Plus size={16} className="mr-2" />
                Add Company
              </Button>
            </CardContent>
          </Card>
        ) : viewMode === "cards" ? (
          <div className="space-y-8">
            {Object.entries(groupedCompanies).map(([country, countryCompanies]) => (
              <div key={country} className="space-y-4">
                {/* Country Header */}
                <div className="flex items-center space-x-3 pb-2 border-b border-border">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                    <MapPin className="text-primary" size={16} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{country}</h3>
                    <p className="text-sm text-muted-foreground">
                      {countryCompanies.length} compan{countryCompanies.length === 1 ? 'y' : 'ies'}
                    </p>
                  </div>
                </div>

                {/* Companies Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {countryCompanies.map((company: Company) => (
                    <Card 
                      key={company.id} 
                      className="hover:shadow-md transition-all duration-200"
                      data-testid={`company-card-${company.id}`}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                              <Building className="text-primary-foreground" size={16} />
                            </div>
                            <div>
                              <CardTitle className="text-base" data-testid={`company-name-${company.id}`}>
                                {company.name}
                              </CardTitle>
                              <p className="text-sm text-muted-foreground" data-testid={`company-domain-${company.id}`}>
                                {company.domain}
                              </p>
                            </div>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-accent rounded-md"
                                data-testid={`button-company-menu-${company.id}`}
                              >
                                <MoreHorizontal size={16} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem 
                                onClick={() => handleEditCompany(company)}
                                data-testid={`button-edit-company-${company.id}`}
                                className="cursor-pointer"
                              >
                                <Edit size={14} className="mr-2" />
                                Edit Company
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to delete ${company.name}? This action cannot be undone.`)) {
                                    deleteCompanyMutation.mutate(company.id);
                                  }
                                }}
                                disabled={deleteCompanyMutation.isPending}
                                className="text-destructive focus:text-destructive cursor-pointer"
                                data-testid={`button-delete-company-${company.id}`}
                              >
                                <Trash2 size={14} className="mr-2" />
                                Delete Company
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </CardHeader>
                
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {company.description && (
                      <p className="text-sm text-muted-foreground" data-testid={`company-description-${company.id}`}>
                        {company.description}
                      </p>
                    )}
                    
                    {company.industry && (
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="text-muted-foreground">Industry:</span>
                        <span data-testid={`company-industry-${company.id}`}>{company.industry}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-2 text-sm">
                      <Globe className="text-muted-foreground" size={14} />
                      <a 
                        href={company.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline truncate"
                        data-testid={`company-website-${company.id}`}
                      >
                        {company.website}
                      </a>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="flex items-center space-x-2 text-sm">
                      <Users size={14} className="text-muted-foreground" />
                      <span data-testid={`company-contact-count-${company.id}`}>
                        {company.contactCount} contacts
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditCompany(company)}
                        className="h-7 px-2 text-xs"
                        data-testid={`button-edit-company-alt-${company.id}`}
                      >
                        <Edit size={12} className="mr-1" />
                        Edit
                      </Button>
                      <div className="text-xs text-muted-foreground">
                        {company.lastCrawledAt ? (
                          <div className="flex items-center space-x-1">
                            <Calendar size={12} />
                            <span>
                              Crawled {new Date(company.lastCrawledAt).toLocaleDateString()}
                            </span>
                          </div>
                        ) : (
                          "Never crawled"
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
        ) : (
          <div className="space-y-4">
            <Tabs value={odooFilter} onValueChange={(value) => setOdooFilter(value as "all" | "not-in-odoo")}>
              <TabsList>
                <TabsTrigger value="all" data-testid="tab-all-companies">
                  All
                </TabsTrigger>
                <TabsTrigger value="not-in-odoo" data-testid="tab-not-in-odoo">
                  Not in Odoo
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={companies ? (companies.length > 0 && selectedCompanyIds.size === companies.length) : false}
                          onCheckedChange={handleSelectAll}
                          data-testid="checkbox-select-all"
                        />
                      </TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Website</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Industry</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Contacts</TableHead>
                      <TableHead>Odoo Status</TableHead>
                      <TableHead>Odoo ID</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {companies?.map((company) => (
                      <TableRow key={company.id} data-testid={`company-row-${company.id}`}>
                        <TableCell>
                          <Checkbox
                            checked={selectedCompanyIds.has(company.id)}
                            onCheckedChange={() => handleSelectCompany(company.id)}
                            data-testid={`checkbox-company-${company.id}`}
                          />
                        </TableCell>
                        <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                            <Building className="text-primary-foreground" size={14} />
                          </div>
                          <div>
                            <p className="font-medium">{company.name}</p>
                            <p className="text-sm text-muted-foreground">{company.domain}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1 text-sm"
                        >
                          {company.website}
                          <Globe className="h-3 w-3" />
                        </a>
                      </TableCell>
                      <TableCell>
                        {company.email ? (
                          <a
                            href={`mailto:${company.email}`}
                            className="text-primary hover:underline text-sm inline-flex items-center gap-1"
                          >
                            <Mail size={14} />
                            {company.email}
                          </a>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => discoverEmailMutation.mutate(company.id)}
                            disabled={discoverEmailMutation.isPending}
                            className="h-7 text-xs"
                            data-testid={`button-discover-email-${company.id}`}
                          >
                            {discoverEmailMutation.isPending ? (
                              <Loader2 size={12} className="mr-1 animate-spin" />
                            ) : (
                              <Mail size={12} className="mr-1" />
                            )}
                            Discover
                          </Button>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {company.industry || "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {company.size || "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {company.location || "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Users size={14} className="text-muted-foreground" />
                          <span className="text-sm">{company.contactCount}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {company.odooStatus === 'exists' ? (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Exists
                          </Badge>
                        ) : company.odooStatus === 'new' ? (
                          <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">
                            <XCircle className="h-3 w-3 mr-1" />
                            New
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            <span className="text-xs">Not Checked</span>
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm" data-testid={`table-odoo-id-${company.id}`}>
                        {company.odooId ? (
                          <span className="font-mono">{company.odooId}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditCompany(company)}
                            data-testid={`button-edit-table-${company.id}`}
                          >
                            <Edit size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete ${company.name}?`)) {
                                deleteCompanyMutation.mutate(company.id);
                              }
                            }}
                            disabled={deleteCompanyMutation.isPending}
                            data-testid={`button-delete-table-${company.id}`}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {selectedCompanyIds.size > 0 && (
            <div className="flex items-center justify-between p-4 bg-card border border-border rounded-lg">
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium" data-testid="text-selection-count">
                  {selectedCompanyIds.size} selected
                </span>
              </div>
              <Button
                onClick={handleImportSelected}
                disabled={importToOdooMutation.isPending}
                data-testid="button-import-to-odoo"
              >
                {importToOdooMutation.isPending ? (
                  <Loader2 size={16} className="mr-2 animate-spin" />
                ) : (
                  <Upload size={16} className="mr-2" />
                )}
                Import into Odoo
              </Button>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}
