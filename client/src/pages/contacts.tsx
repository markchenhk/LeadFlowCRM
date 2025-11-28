import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Mail, Building, User, Phone, Linkedin, MoreHorizontal, Globe, X, Grid3X3, List, ExternalLink, Target, CheckCircle, XCircle, Loader2, Download, UserPlus, RefreshCw, Upload } from "lucide-react";
import EmailAlternativesDialog from "@/components/crm/email-alternatives-dialog";
import ManualContactDialog from "@/components/crm/manual-contact-dialog";
import type { Contact, Company } from "@shared/schema";
import * as XLSX from 'xlsx';

export default function Contacts() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [odooFilter, setOdooFilter] = useState<"all" | "not-in-odoo">("all");
  const [alternativesDialog, setAlternativesDialog] = useState<{
    isOpen: boolean;
    contactId: string;
    contactName: string;
    domain: string;
    alternatives: any[];
  }>({
    isOpen: false,
    contactId: "",
    contactName: "",
    domain: "",
    alternatives: []
  });
  const [manualContactDialog, setManualContactDialog] = useState(false);
  const [processingEmailContacts, setProcessingEmailContacts] = useState<Set<string>>(new Set());
  const [processingVerifyContacts, setProcessingVerifyContacts] = useState<Set<string>>(new Set());
  const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: allContacts, isLoading } = useQuery<(Contact & { company: Company })[]>({
    queryKey: ["/api/contacts"],
  });

  const contacts = odooFilter === "not-in-odoo"
    ? allContacts?.filter(c => c.company && c.company.odooStatus === 'new')
    : allContacts;

  const updateContactMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Contact> }) => {
      const response = await apiRequest("PUT", `/api/contacts/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "Contact Updated",
        description: "Contact information has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update contact.",
        variant: "destructive",
      });
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/contacts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Contact Deleted",
        description: "Contact has been removed from your CRM.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete contact.",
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
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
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

  const findEmailMutation = useMutation({
    mutationFn: async (contactId: string) => {
      setProcessingEmailContacts(prev => new Set([...prev, contactId]));
      const response = await apiRequest("POST", `/api/contacts/${contactId}/find-email`);
      return response.json();
    },
    onSuccess: (data, contactId) => {
      setProcessingEmailContacts(prev => {
        const newSet = new Set(prev);
        newSet.delete(contactId);
        return newSet;
      });
      if (data.hunterData?.alternatives) {
        // Show alternatives dialog
        const contact = contacts?.find(c => c.id === contactId);
        setAlternativesDialog({
          isOpen: true,
          contactId,
          contactName: contact?.name || contact?.email?.split('@')[0] || 'Contact',
          domain: data.hunterData.alternatives.domain,
          alternatives: data.hunterData.alternatives.emails
        });
      } else {
        queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
        if (data.hunterData?.email) {
          toast({
            title: "Email Found!",
            description: `Found email: ${data.hunterData.email} (Score: ${data.hunterData.score || 0}%)`,
          });
        } else {
          toast({
            title: "No Email Found",
            description: data.hunterData?.message || "Could not find an email for this contact.",
          });
        }
      }
    },
    onError: (error: any, contactId) => {
      setProcessingEmailContacts(prev => {
        const newSet = new Set(prev);
        newSet.delete(contactId);
        return newSet;
      });
      toast({
        title: "Email Discovery Failed",
        description: error.message || "Failed to find email address.",
        variant: "destructive",
      });
    },
  });

  const assignEmailMutation = useMutation({
    mutationFn: async ({ contactId, email }: { contactId: string; email: string }) => {
      const response = await apiRequest("POST", `/api/contacts/${contactId}/assign-email`, { email });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "Email Assigned",
        description: `Email ${data.contact?.email} has been assigned to the contact.`,
      });
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to assign email to contact.",
        variant: "destructive",
      });
    },
  });

  const createManualContactMutation = useMutation({
    mutationFn: async (contactData: {
      name: string;
      email: string;
      title?: string;
      department?: string;
      linkedinUrl?: string;
      companyName: string;
      companyDomain: string;
    }) => {
      const response = await apiRequest("POST", "/api/contacts/manual", contactData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Contact Added",
        description: "Contact has been successfully added to your CRM.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Add Contact",
        description: error.message || "An error occurred while adding the contact.",
        variant: "destructive",
      });
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: async (contactId: string) => {
      setProcessingVerifyContacts(prev => new Set([...prev, contactId]));
      const response = await apiRequest("POST", `/api/contacts/${contactId}/verify-email`);
      return response.json();
    },
    onSuccess: (data, contactId) => {
      setProcessingVerifyContacts(prev => {
        const newSet = new Set(prev);
        newSet.delete(contactId);
        return newSet;
      });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "Email Verified",
        description: `Verification status: ${data.verification.status}`,
      });
    },
    onError: (error: any, contactId) => {
      setProcessingVerifyContacts(prev => {
        const newSet = new Set(prev);
        newSet.delete(contactId);
        return newSet;
      });
      toast({
        title: "Verification Failed",
        description: error.message || "Failed to verify email address.",
        variant: "destructive",
      });
    },
  });

  const getContactStatus = (contact: Contact) => {
    // If email is found (not a placeholder), show "email" status
    if (contact.email && !contact.email.includes('@no-email-access') && !contact.email.startsWith('contact-')) {
      return "email";
    }
    return contact.status || "discovered";
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "discovered": return "default";
      case "email": return "default"; // Will be styled as green
      case "contacted": return "secondary";
      case "responded": return "outline";
      case "qualified": return "default";
      default: return "default";
    }
  };

  const importToOdooMutation = useMutation({
    mutationFn: async (contactIds: string[]) => {
      const response = await apiRequest("POST", "/api/contacts/import-to-odoo", { contactIds });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      setSelectedContactIds(new Set());
      toast({
        title: "Import Complete",
        description: `Successfully imported ${data.created} contacts to Odoo. ${data.failed > 0 ? `${data.failed} failed.` : ''}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to import contacts to Odoo.",
        variant: "destructive",
      });
    },
  });

  const handleSelectAllForCompany = (domainContacts: (Contact & { company: Company })[]) => {
    const contactIdsInDomain = domainContacts.map(c => c.id);
    const allSelected = contactIdsInDomain.every(id => selectedContactIds.has(id));
    
    const newSelected = new Set(selectedContactIds);
    if (allSelected) {
      contactIdsInDomain.forEach(id => newSelected.delete(id));
    } else {
      contactIdsInDomain.forEach(id => newSelected.add(id));
    }
    setSelectedContactIds(newSelected);
  };

  const handleSelectContact = (contactId: string) => {
    const newSelected = new Set(selectedContactIds);
    if (newSelected.has(contactId)) {
      newSelected.delete(contactId);
    } else {
      newSelected.add(contactId);
    }
    setSelectedContactIds(newSelected);
  };

  const handleImportSelected = () => {
    if (selectedContactIds.size === 0) {
      toast({
        title: "No Selection",
        description: "Please select contacts to import.",
        variant: "destructive",
      });
      return;
    }

    importToOdooMutation.mutate(Array.from(selectedContactIds));
  };

  const getInitials = (contact: Contact & { company: Company }) => {
    if (contact.name) {
      return contact.name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return contact.email[0].toUpperCase();
  };

  // Filter contacts first
  const filteredContacts = contacts?.filter((contact: Contact & { company: Company }) => {
    if (statusFilter !== "all" && getContactStatus(contact) !== statusFilter) {
      return false;
    }
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase();
      return (
        contact.name?.toLowerCase().includes(searchLower) ||
        contact.email?.toLowerCase().includes(searchLower) ||
        contact.company.name?.toLowerCase().includes(searchLower) ||
        contact.title?.toLowerCase().includes(searchLower) ||
        contact.department?.toLowerCase().includes(searchLower)
      );
    }
    return true;
  }) || [];

  const exportToExcel = () => {
    if (!contacts || contacts.length === 0) {
      toast({
        title: "No Data",
        description: "No contacts to export.",
        variant: "destructive",
      });
      return;
    }

    // Prepare data for export
    const exportData = filteredContacts.map(contact => ({
      'Name': contact.name || contact.email.split('@')[0],
      'Email': contact.email,
      'Title': contact.title || '',
      'Company': contact.company.name,
      'Domain': contact.company.domain,
      'Department': contact.department || '',
      'LinkedIn': contact.linkedinUrl || '',
      'Source': contact.source || '',
      'Status': getContactStatus(contact),
      'Created': new Date(contact.createdAt).toLocaleDateString(),
    }));

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    
    // Auto-size columns
    const cols = [
      { width: 20 }, // Name
      { width: 30 }, // Email
      { width: 25 }, // Title
      { width: 25 }, // Company
      { width: 20 }, // Domain
      { width: 15 }, // Department
      { width: 30 }, // LinkedIn
      { width: 15 }, // Source
      { width: 12 }, // Status
      { width: 12 }, // Created
    ];
    worksheet['!cols'] = cols;

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts');
    
    // Generate filename with current date
    const now = new Date();
    const filename = `atomleads-contacts-${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}.xlsx`;
    
    // Save file
    XLSX.writeFile(workbook, filename);
    
    toast({
      title: "Export Complete",
      description: `Exported ${filteredContacts.length} contacts to ${filename}`,
    });
  };

  // Group contacts by domain
  const groupedContacts = filteredContacts.reduce((groups, contact) => {
    const domain = contact.company.domain;
    if (!groups[domain]) {
      groups[domain] = [];
    }
    groups[domain].push(contact);
    return groups;
  }, {} as Record<string, (Contact & { company: Company })[]>);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex flex-col gap-3 sm:gap-4">
          {/* Title Row */}
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              {filteredContacts.length > 0 && filteredContacts[0].company ? (
                <>
                  <h2 className="text-xl sm:text-2xl font-bold truncate">{filteredContacts[0].company.name}</h2>
                  <p className="text-sm text-muted-foreground truncate">{filteredContacts[0].company.domain} • {filteredContacts.length} contacts</p>
                </>
              ) : (
                <>
                  <h2 className="text-xl sm:text-2xl font-bold">Contacts</h2>
                  <p className="text-sm text-muted-foreground">Manage your contact database</p>
                </>
              )}
            </div>
            {/* View Toggle - Desktop */}
            <div className="hidden sm:flex items-center border rounded-md">
              <Button
                variant={viewMode === "cards" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("cards")}
                className="rounded-r-none"
                data-testid="button-view-cards"
              >
                <Grid3X3 size={16} />
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="rounded-l-none"
                data-testid="button-view-table"
              >
                <List size={16} />
              </Button>
            </div>
          </div>
          
          {/* Search and Filter Row */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
            <div className="flex items-center space-x-2 flex-1">
              <Search size={16} className="text-muted-foreground flex-shrink-0" />
              <Input
                placeholder="Search contacts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-64"
                data-testid="input-search-contacts"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-32" data-testid="select-status-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="discovered">Discovered</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="responded">Responded</SelectItem>
                  <SelectItem value="qualified">Qualified</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setManualContactDialog(true)}
              data-testid="button-add-manual-contact"
              className="flex items-center space-x-1 sm:space-x-2"
            >
              <UserPlus size={14} className="sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Add Contact</span>
              <span className="sm:hidden">Add</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => checkOdooStatusMutation.mutate()}
              disabled={checkOdooStatusMutation.isPending}
              data-testid="button-refresh-odoo"
              className="flex items-center space-x-1 sm:space-x-2"
            >
              {checkOdooStatusMutation.isPending ? (
                <Loader2 size={14} className="animate-spin sm:w-4 sm:h-4" />
              ) : (
                <RefreshCw size={14} className="sm:w-4 sm:h-4" />
              )}
              <span className="hidden sm:inline">Check Odoo</span>
              <span className="sm:hidden">Odoo</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={exportToExcel}
              disabled={!filteredContacts.length}
              data-testid="button-export-excel"
              className="flex items-center space-x-1 sm:space-x-2"
            >
              <Download size={14} className="sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Export Excel</span>
              <span className="sm:hidden">Export</span>
            </Button>
            {/* View Toggle - Mobile */}
            <div className="flex sm:hidden items-center border rounded-md ml-auto">
              <Button
                variant={viewMode === "cards" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("cards")}
                className="rounded-r-none px-2"
                data-testid="button-view-cards-mobile"
              >
                <Grid3X3 size={14} />
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="rounded-l-none px-2"
                data-testid="button-view-table-mobile"
              >
                <List size={14} />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-6">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading contacts...
          </div>
        ) : filteredContacts.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <User className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No contacts found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery ? "No contacts match your search criteria." : "Start by crawling a company website to discover contacts."}
              </p>
            </CardContent>
          </Card>
        ) : viewMode === "cards" ? (
          <div className="space-y-6">
            {/* Group contacts by email domain */}
            {Object.entries(
              filteredContacts.reduce((groups: Record<string, (Contact & { company: Company })[]>, contact) => {
                const emailDomain = contact.email.split('@')[1] || 'unknown';
                if (!groups[emailDomain]) groups[emailDomain] = [];
                groups[emailDomain].push(contact);
                return groups;
              }, {})
            ).map(([emailDomain, domainContacts]) => (
              <div key={emailDomain}>
                {/* Domain Header */}
                <div className="flex items-center space-x-3 mb-3 p-3 bg-muted/30 rounded-lg">
                  <Globe className="text-muted-foreground" size={20} />
                  <div>
                    <h3 className="font-semibold text-lg">{emailDomain}</h3>
                    <p className="text-sm text-muted-foreground">{domainContacts.length} contact{domainContacts.length > 1 ? 's' : ''}</p>
                  </div>
                </div>
                
                {/* Domain Contacts Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {domainContacts.map((contact: Contact & { company: Company }) => (
                    <Card 
                      key={contact.id} 
                      className="contact-card hover:shadow-md transition-all duration-200"
                      data-testid={`contact-card-${contact.id}`}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-2 flex-1">
                            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-primary-foreground font-medium text-sm">
                                {getInitials(contact)}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="font-semibold text-sm truncate mb-0.5" data-testid={`contact-name-${contact.id}`}>
                                {contact.name || contact.email.split('@')[0]}
                              </h4>
                              <p className="text-xs text-primary font-medium truncate" data-testid={`contact-title-${contact.id}`}>
                                {contact.title || "No title"}
                              </p>
                            </div>
                          </div>
                          <Badge 
                            variant={getStatusBadgeVariant(getContactStatus(contact))}
                            className={`text-xs px-1.5 py-0.5 ${getContactStatus(contact) === "email" ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900 dark:text-green-100" : ""}`}
                          >
                            {getContactStatus(contact)}
                          </Badge>
                        </div>
                        
                        <div className="space-y-1 mb-3">
                          <div className="flex items-center space-x-1 text-xs">
                            <Mail className="text-muted-foreground" size={12} />
                            <span className="truncate" data-testid={`contact-email-${contact.id}`}>
                              {contact.email}
                            </span>
                          </div>
                          
                          {contact.phone && (
                            <div className="flex items-center space-x-1 text-xs">
                              <Phone className="text-muted-foreground" size={12} />
                              <span className="truncate" data-testid={`contact-phone-${contact.id}`}>
                                {contact.phone}
                              </span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex space-x-1">
                          <Select
                            value={contact.status || "discovered"}
                            onValueChange={(value) => 
                              updateContactMutation.mutate({ 
                                id: contact.id, 
                                updates: { status: value } 
                              })
                            }
                          >
                            <SelectTrigger className="h-6 text-xs flex-1" data-testid={`select-status-${contact.id}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="discovered">Discovered</SelectItem>
                              <SelectItem value="contacted">Contacted</SelectItem>
                              <SelectItem value="responded">Responded</SelectItem>
                              <SelectItem value="qualified">Qualified</SelectItem>
                            </SelectContent>
                          </Select>
                          
                          {/* Email Discovery Button */}
                          {(!contact.email || contact.email === 'N/A' || contact.email.includes('@example.com') || contact.email.startsWith('contact-')) && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="h-6 px-1"
                              onClick={() => findEmailMutation.mutate(contact.id)}
                              disabled={processingEmailContacts.has(contact.id)}
                              title="Find email using Hunter.io"
                              data-testid={`button-find-email-${contact.id}`}
                            >
                              {processingEmailContacts.has(contact.id) ? (
                                <Loader2 className="animate-spin" size={12} />
                              ) : (
                                <Target size={12} />
                              )}
                            </Button>
                          )}
                          
                          {/* Email Verification Button */}
                          {contact.email && contact.email !== 'N/A' && !contact.email.includes('@example.com') && !contact.email.startsWith('contact-') && contact.status !== 'verified' && contact.status !== 'invalid' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="h-6 px-1"
                              onClick={() => verifyEmailMutation.mutate(contact.id)}
                              disabled={processingVerifyContacts.has(contact.id)}
                              title="Verify email with Hunter.io"
                              data-testid={`button-verify-email-${contact.id}`}
                            >
                              {processingVerifyContacts.has(contact.id) ? (
                                <Loader2 className="animate-spin" size={12} />
                              ) : (
                                <CheckCircle size={12} />
                              )}
                            </Button>
                          )}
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
                <TabsTrigger value="all" data-testid="tab-all-contacts">
                  All
                </TabsTrigger>
                <TabsTrigger value="not-in-odoo" data-testid="tab-not-in-odoo-contacts">
                  Not in Odoo
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="space-y-6">
              {Object.entries(groupedContacts).map(([domain, domainContacts]) => (
                <Card key={domain}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <Building className="text-primary" size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-lg">{domainContacts[0].company.name}</h3>
                          {domainContacts[0].company.odooId && (
                            <Badge variant="outline" className="text-xs font-mono">
                              ID: {domainContacts[0].company.odooId}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground flex items-center">
                          <Globe size={14} className="mr-1" />
                          {domain} • {domainContacts.length} contact{domainContacts.length > 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={domainContacts.every(c => selectedContactIds.has(c.id)) && domainContacts.length > 0}
                            onCheckedChange={() => handleSelectAllForCompany(domainContacts)}
                            data-testid={`checkbox-select-all-${domain}`}
                          />
                        </TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>LinkedIn</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Odoo</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {domainContacts.map((contact: Contact & { company: Company }) => (
                  <TableRow key={contact.id} data-testid={`contact-row-${contact.id}`}>
                    <TableCell>
                      <Checkbox
                        checked={selectedContactIds.has(contact.id)}
                        onCheckedChange={() => handleSelectContact(contact.id)}
                        data-testid={`checkbox-contact-${contact.id}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                          <span className="text-primary-foreground font-medium text-xs">
                            {getInitials(contact)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium" data-testid={`table-contact-name-${contact.id}`}>
                            {contact.name || contact.email.split('@')[0]}
                          </p>
                          {contact.isVerified && (
                            <Badge variant="secondary" className="text-xs">Verified</Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Mail className="text-muted-foreground" size={14} />
                        <span className="text-sm" data-testid={`table-contact-email-${contact.id}`}>
                          {contact.email}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm" data-testid={`table-contact-title-${contact.id}`}>
                        {contact.title || "-"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Building className="text-muted-foreground" size={14} />
                        <span className="text-sm" data-testid={`table-contact-company-${contact.id}`}>
                          {contact.company.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Globe className="text-muted-foreground" size={14} />
                        <span className="text-sm text-muted-foreground" data-testid={`table-contact-domain-${contact.id}`}>
                          {contact.company.domain}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm" data-testid={`table-contact-department-${contact.id}`}>
                        {contact.department || "-"}
                      </span>
                    </TableCell>
                    <TableCell>
                      {contact.linkedinUrl ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => window.open(contact.linkedinUrl!, '_blank')}
                          data-testid={`table-contact-linkedin-${contact.id}`}
                        >
                          <Linkedin className="text-blue-600" size={16} />
                          <ExternalLink className="text-muted-foreground ml-1" size={12} />
                        </Button>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Globe className="text-muted-foreground" size={14} />
                        <span className="text-sm text-muted-foreground">
                          {contact.source && getContactStatus(contact) === "discovered" 
                            ? contact.source.split('/').pop() || contact.source 
                            : getContactStatus(contact) === "email" 
                            ? "Email found" 
                            : "-"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={getContactStatus(contact)}
                        onValueChange={(value) => 
                          updateContactMutation.mutate({ 
                            id: contact.id, 
                            updates: { status: value } 
                          })
                        }
                      >
                        <SelectTrigger className="w-32" data-testid={`table-select-status-${contact.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="discovered">Discovered</SelectItem>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="contacted">Contacted</SelectItem>
                          <SelectItem value="responded">Responded</SelectItem>
                          <SelectItem value="qualified">Qualified</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      {contact.company.odooStatus === 'exists' ? (
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Exists
                        </Badge>
                      ) : contact.company.odooStatus === 'new' ? (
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
                    <TableCell>
                      <div className="flex space-x-1">
                        {/* Email Discovery Button */}
                        {(!contact.email || contact.email === 'N/A' || contact.email.includes('@example.com') || contact.email.startsWith('contact-')) && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => findEmailMutation.mutate(contact.id)}
                            disabled={processingEmailContacts.has(contact.id)}
                            title="Find email using Hunter.io"
                            data-testid={`table-button-find-email-${contact.id}`}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-primary"
                          >
                            {processingEmailContacts.has(contact.id) ? (
                              <Loader2 className="animate-spin" size={14} />
                            ) : (
                              <Target size={14} />
                            )}
                          </Button>
                        )}
                        
                        {/* Email Verification Button */}
                        {contact.email && contact.email !== 'N/A' && !contact.email.includes('@example.com') && !contact.email.startsWith('contact-') && contact.status !== 'verified' && contact.status !== 'invalid' && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => verifyEmailMutation.mutate(contact.id)}
                            disabled={processingVerifyContacts.has(contact.id)}
                            title="Verify email with Hunter.io"
                            data-testid={`table-button-verify-email-${contact.id}`}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-green-600"
                          >
                            {processingVerifyContacts.has(contact.id) ? (
                              <Loader2 className="animate-spin" size={14} />
                            ) : (
                              <CheckCircle size={14} />
                            )}
                          </Button>
                        )}
                        
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => deleteContactMutation.mutate(contact.id)}
                          disabled={deleteContactMutation.isPending}
                          data-testid={`table-button-delete-${contact.id}`}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                        >
                          <X size={16} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ))}
            </div>
          </div>
        )}

        {/* Selection Count and Import Button (Table View Only) */}
        {viewMode === "table" && selectedContactIds.size > 0 && (
          <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground rounded-lg shadow-lg px-6 py-3 flex items-center gap-6 z-50">
            <div className="flex items-center gap-2">
              <CheckCircle size={20} />
              <span className="text-sm font-medium" data-testid="text-selection-count">
                {selectedContactIds.size} selected
              </span>
            </div>
            <Button
              onClick={handleImportSelected}
              disabled={importToOdooMutation.isPending}
              variant="secondary"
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

      {/* Email Alternatives Dialog */}
      <EmailAlternativesDialog
        isOpen={alternativesDialog.isOpen}
        onClose={() => setAlternativesDialog(prev => ({ ...prev, isOpen: false }))}
        onSelectEmail={(email) => {
          assignEmailMutation.mutate({ 
            contactId: alternativesDialog.contactId, 
            email 
          });
          setAlternativesDialog(prev => ({ ...prev, isOpen: false }));
        }}
        contactName={alternativesDialog.contactName}
        domain={alternativesDialog.domain}
        alternatives={alternativesDialog.alternatives}
      />

      {/* Manual Contact Dialog */}
      <ManualContactDialog
        isOpen={manualContactDialog}
        onClose={() => setManualContactDialog(false)}
        onSubmit={async (data) => {
          await createManualContactMutation.mutateAsync(data);
        }}
        isLoading={createManualContactMutation.isPending}
      />
    </div>
  );
}
