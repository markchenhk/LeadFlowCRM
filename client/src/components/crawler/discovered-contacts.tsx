import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Building, Mail, Plus, Briefcase, User, Users, MapPin, LinkedinIcon, Edit, Save, X, AlertCircle, Download } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import * as XLSX from "xlsx";

interface DiscoveredEmail {
  email: string;
  source: string;
  name?: string;
  title?: string;
  department?: string;
  linkedinUrl?: string;
  location?: string;
  company?: string;
  companySize?: string;
  industry?: string;
  seniority?: string;
  headline?: string;
  confidence?: number;
  companyDomain?: string;
  companyUrl?: string;
}

// Location options for the dropdown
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
  { value: "Netherlands", label: "Netherlands" },
  { value: "Switzerland", label: "Switzerland" },
  { value: "Sweden", label: "Sweden" },
  { value: "India", label: "India" },
  { value: "Thailand", label: "Thailand" },
  { value: "Malaysia", label: "Malaysia" },
  { value: "Philippines", label: "Philippines" },
  { value: "Indonesia", label: "Indonesia" },
  { value: "Vietnam", label: "Vietnam" },
  { value: "Brazil", label: "Brazil" },
  { value: "Mexico", label: "Mexico" },
  { value: "Other", label: "Other" },
];

interface DiscoveredContactsProps {
  emails: DiscoveredEmail[];
  sessionId: string;
  companyId: string;
  searchDomain?: string | null;
}

export default function DiscoveredContacts({ emails, sessionId, companyId, searchDomain }: DiscoveredContactsProps) {
  const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set());
  const [isEditingCompany, setIsEditingCompany] = useState(false);
  const [editedCompanyInfo, setEditedCompanyInfo] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const addContactsMutation = useMutation({
    mutationFn: async (contactsData: any[]) => {
      return await apiRequest("POST", "/api/contacts/batch", { contacts: contactsData });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      
      toast({
        title: "Success",
        description: `${selectedEmails.size} contacts added successfully!`,
        variant: "default",
      });
      setSelectedEmails(new Set());
    },
    onError: (error: any) => {
      console.error("Error adding contacts:", error);
      toast({
        title: "Error",
        description: "Failed to add contacts. Please try again.",
        variant: "destructive",
      });
    },
  });

  const toggleEmailSelection = (email: string) => {
    const newSelected = new Set(selectedEmails);
    if (newSelected.has(email)) {
      newSelected.delete(email);
    } else {
      newSelected.add(email);
    }
    setSelectedEmails(newSelected);
  };

  const selectAllEmails = () => {
    const allEmails = new Set(actualEmailContacts.map(email => email.email));
    setSelectedEmails(allEmails);
  };

  const deselectAllEmails = () => {
    setSelectedEmails(new Set());
  };

  const addSelectedContacts = () => {
    const selectedEmailData = actualEmailContacts.filter(emailData => 
      selectedEmails.has(emailData.email)
    );

    if (selectedEmailData.length === 0) {
      toast({
        title: "No Contacts Selected",
        description: "Please select at least one contact to add.",
        variant: "destructive",
      });
      return;
    }

    const contactsData = selectedEmailData.map(emailData => ({
      email: emailData.email,
      name: emailData.name || null,
      title: emailData.title || null,
      department: emailData.department || null,
      linkedinUrl: emailData.linkedinUrl || null,
      source: emailData.source,
      companyName: getCurrentCompanyInfo()?.name || emailData.company || null,
      companyDomain: searchDomain || emailData.companyDomain || null,
      companyUrl: searchDomain ? `https://${searchDomain}` : (emailData.companyUrl || null),
      location: getCurrentCompanyInfo()?.location || emailData.location || null,
      industry: getCurrentCompanyInfo()?.industry || emailData.industry || null,
      companySize: getCurrentCompanyInfo()?.companySize || emailData.companySize || null,
      status: "discovered",
      isVerified: false
    }));

    addContactsMutation.mutate(contactsData);
  };

  const exportContactsToCSV = () => {
    // Determine which contacts to export: selected ones or all
    const contactsToExport = selectedEmails.size > 0
      ? actualEmailContacts.filter(email => selectedEmails.has(email.email))
      : actualEmailContacts;

    if (contactsToExport.length === 0) {
      toast({
        title: "No contacts to export",
        description: "There are no contacts available to export.",
        variant: "destructive",
      });
      return;
    }

    const companyInfo = getCurrentCompanyInfo();

    // Prepare data for CSV export
    const csvData = contactsToExport.map(contact => ({
      'Name': contact.name || '',
      'Email': contact.email || '',
      'Title': contact.title || '',
      'Department': contact.department || '',
      'Seniority': contact.seniority || '',
      'Company': companyInfo?.name || contact.company || '',
      'Domain': companyInfo?.domain || searchDomain || contact.companyDomain || '',
      'Industry': companyInfo?.industry || contact.industry || '',
      'Company Size': companyInfo?.companySize || contact.companySize || '',
      'Location': companyInfo?.location || contact.location || '',
      'LinkedIn': contact.linkedinUrl || '',
      'Source': contact.source || '',
      'Confidence': contact.confidence ? `${contact.confidence}%` : '',
    }));

    // Create workbook and worksheet
    const ws = XLSX.utils.json_to_sheet(csvData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Contacts');

    // Generate filename with company name or domain and timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    const companyIdentifier = companyInfo?.name || searchDomain || 'contacts';
    const cleanIdentifier = companyIdentifier.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    const fullFilename = `${cleanIdentifier}-contacts-${timestamp}.csv`;

    // Download the file
    XLSX.writeFile(wb, fullFilename);

    toast({
      title: "Export successful",
      description: `${contactsToExport.length} contact${contactsToExport.length !== 1 ? 's' : ''} exported to ${fullFilename}`,
    });
  };

  const getInitials = (name: string | undefined, email: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return email.slice(0, 2).toUpperCase();
  };

  const handleEditCompany = () => {
    setEditedCompanyInfo({
      name: companyInfo?.name || '',
      domain: companyInfo?.domain || '',
      industry: companyInfo?.industry || '',
      companySize: companyInfo?.companySize || '',
      location: companyInfo?.location || ''
    });
    setIsEditingCompany(true);
  };

  const handleSaveCompanyEdit = () => {
    if (!editedCompanyInfo?.name?.trim()) {
      toast({
        title: "Company name required",
        description: "Please enter a company name before saving.",
        variant: "destructive",
      });
      return;
    }
    
    setIsEditingCompany(false);
    toast({
      title: "Company information updated",
      description: "The updated information will be used when saving contacts.",
      variant: "default",
    });
  };

  const handleCancelEdit = () => {
    setIsEditingCompany(false);
    setEditedCompanyInfo(null);
  };

  const getCurrentCompanyInfo = () => {
    if (isEditingCompany && editedCompanyInfo) {
      return editedCompanyInfo;
    }
    if (!isEditingCompany && editedCompanyInfo) {
      // Use edited info even after saving
      return editedCompanyInfo;
    }
    return companyInfo;
  };

  // Separate company data from actual email contacts
  const companyDataEntries = emails.filter(email => 
    email.source === 'pubrio-company-data' || 
    email.source === 'pubrio API' || 
    email.title === 'Company Information'
  );
  const actualEmailContacts = emails.filter(email => 
    email.source !== 'pubrio-company-data' && 
    email.source !== 'pubrio API' && 
    email.title !== 'Company Information'
  );
  
  // Extract company info from Pubrio company data or first email data
  const companyInfo = companyDataEntries.length > 0 ? {
    name: companyDataEntries[0].company,
    domain: searchDomain || companyDataEntries[0].companyDomain,
    industry: companyDataEntries[0].industry,
    companySize: companyDataEntries[0].companySize,
    location: companyDataEntries[0].location
  } : actualEmailContacts.length > 0 ? {
    name: actualEmailContacts[0].company,
    domain: searchDomain || actualEmailContacts[0].companyDomain,
    industry: actualEmailContacts[0].industry,
    companySize: actualEmailContacts[0].companySize,
    location: actualEmailContacts[0].location
  } : null;
  
  // Group actual email contacts by source
  const emailsBySource = actualEmailContacts.reduce((groups: Record<string, DiscoveredEmail[]>, email) => {
    const source = email.source || 'unknown';
    if (!groups[source]) groups[source] = [];
    groups[source].push(email);
    return groups;
  }, {});

  return (
    <div className="space-y-6" data-testid="discovered-contacts">
      {/* Company Info Card */}
      {companyInfo && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">Company Information</CardTitle>
              {!isEditingCompany ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEditCompany}
                  data-testid="button-edit-company"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSaveCompanyEdit}
                    data-testid="button-save-company"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancelEdit}
                    data-testid="button-cancel-company-edit"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {/* Show company information form directly if data is incomplete */}
            {!isEditingCompany && getCurrentCompanyInfo() && (!getCurrentCompanyInfo()?.name || !getCurrentCompanyInfo()?.location) ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="company-name-direct" className="text-sm">Company Name</Label>
                    <Input
                      id="company-name-direct"
                      value={editedCompanyInfo?.name || ''}
                      onChange={(e) => setEditedCompanyInfo({ ...editedCompanyInfo, name: e.target.value })}
                      placeholder="Enter company name"
                      className="h-8"
                      data-testid="input-company-name-direct"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="company-domain-direct" className="text-sm">Domain</Label>
                    <Input
                      id="company-domain-direct"
                      value={editedCompanyInfo?.domain || searchDomain || ''}
                      onChange={(e) => setEditedCompanyInfo({ ...editedCompanyInfo, domain: e.target.value })}
                      placeholder="Enter domain"
                      className="h-8"
                      data-testid="input-company-domain-direct"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="company-location-direct" className="text-sm">Location</Label>
                    <Select 
                      value={editedCompanyInfo?.location || ''} 
                      onValueChange={(value) => setEditedCompanyInfo({ ...editedCompanyInfo, location: value })}
                    >
                      <SelectTrigger className="h-8" data-testid="select-company-location-direct">
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                      <SelectContent>
                        {LOCATION_OPTIONS.map((location) => (
                          <SelectItem key={location.value} value={location.value}>
                            {location.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={handleSaveCompanyEdit}
                    data-testid="button-save-company-direct"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save Company Information
                  </Button>
                </div>
              </div>
            ) : !isEditingCompany ? (
              <div className="flex items-start space-x-4">
                <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
                  <Building className="text-primary-foreground" size={24} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold">{getCurrentCompanyInfo()?.name || searchDomain}</h3>
                  {getCurrentCompanyInfo()?.domain && (
                    <p className="text-sm text-muted-foreground">{getCurrentCompanyInfo()?.domain}</p>
                  )}
                  <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                    {getCurrentCompanyInfo()?.industry && (
                      <div className="flex items-center space-x-1">
                        <Building size={14} />
                        <span>{getCurrentCompanyInfo()?.industry}</span>
                      </div>
                    )}
                    {getCurrentCompanyInfo()?.companySize && (
                      <div className="flex items-center space-x-1">
                        <Users size={14} />
                        <span>{getCurrentCompanyInfo()?.companySize} employees</span>
                      </div>
                    )}
                    {getCurrentCompanyInfo()?.location && (
                      <div className="flex items-center space-x-1">
                        <MapPin size={14} />
                        <span>{getCurrentCompanyInfo()?.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-company-name">Company Name</Label>
                    <Input
                      id="edit-company-name"
                      value={editedCompanyInfo?.name || ''}
                      onChange={(e) => setEditedCompanyInfo({ ...editedCompanyInfo, name: e.target.value })}
                      placeholder="Enter company name"
                      data-testid="input-edit-company-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-company-domain">Domain</Label>
                    <Input
                      id="edit-company-domain"
                      value={editedCompanyInfo?.domain || ''}
                      onChange={(e) => setEditedCompanyInfo({ ...editedCompanyInfo, domain: e.target.value })}
                      placeholder="Enter domain"
                      data-testid="input-edit-company-domain"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-company-industry">Industry</Label>
                    <Input
                      id="edit-company-industry"
                      value={editedCompanyInfo?.industry || ''}
                      onChange={(e) => setEditedCompanyInfo({ ...editedCompanyInfo, industry: e.target.value })}
                      placeholder="Enter industry"
                      data-testid="input-edit-company-industry"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-company-size">Company Size</Label>
                    <Input
                      id="edit-company-size"
                      value={editedCompanyInfo?.companySize || ''}
                      onChange={(e) => setEditedCompanyInfo({ ...editedCompanyInfo, companySize: e.target.value })}
                      placeholder="Enter company size"
                      data-testid="input-edit-company-size"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-company-location">Location</Label>
                    <Select 
                      value={editedCompanyInfo?.location || ''} 
                      onValueChange={(value) => setEditedCompanyInfo({ ...editedCompanyInfo, location: value })}
                    >
                      <SelectTrigger data-testid="select-edit-company-location">
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                      <SelectContent>
                        {LOCATION_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Contacts Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-lg font-semibold">
            Email Contacts ({actualEmailContacts.length})
          </CardTitle>
          <div className="flex items-center space-x-2">
            {actualEmailContacts.length > 0 && (
              <>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={exportContactsToCSV}
                  data-testid="button-export-contacts-csv"
                >
                  <Download size={16} className="mr-2" />
                  Export to CSV
                </Button>
                {selectedEmails.size === actualEmailContacts.length ? (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={deselectAllEmails}
                    data-testid="button-deselect-all"
                  >
                    Deselect All
                  </Button>
                ) : (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={selectAllEmails}
                    data-testid="button-select-all"
                  >
                    Select All
                  </Button>
                )}
              </>
            )}
            {selectedEmails.size > 0 && (
              <>
                <Badge variant="secondary" data-testid="selected-count">
                  {selectedEmails.size} selected
                </Badge>
                <Button 
                  onClick={addSelectedContacts}
                  disabled={addContactsMutation.isPending}
                  data-testid="button-add-selected-contacts"
                >
                  <Plus size={16} className="mr-2" />
                  Add Selected
                </Button>
              </>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {actualEmailContacts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No email contacts discovered yet.
            </div>
          ) : (
            <>
              {companyDataEntries.length > 0 && (
                <div className="mb-4 text-xs text-muted-foreground p-2 bg-blue-50 dark:bg-blue-950 rounded border">
                  <strong>Company data enriched by Pubrio</strong> - Industry, size, and location information added
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {actualEmailContacts.map((emailData, index) => (
                  <div
                    key={`${emailData.email}-${index}`}
                    className={`contact-card rounded-lg p-3 border transition-all duration-200 cursor-pointer ${
                      selectedEmails.has(emailData.email)
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-accent hover:shadow-md'
                    }`}
                    onClick={() => toggleEmailSelection(emailData.email)}
                    data-testid={`discovered-contact-${index}`}
                  >
                    {/* Contact Header */}
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2 flex-1">
                        <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-primary-foreground font-medium text-sm">
                            {getInitials(emailData.name, emailData.email)}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm mb-0.5 truncate" data-testid={`contact-name-${index}`}>
                            {emailData.name || emailData.email.split('@')[0]}
                          </h4>
                          {emailData.title && (
                            <p className="text-xs text-primary font-medium truncate" data-testid={`contact-title-${index}`}>
                              {emailData.title}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-muted-foreground flex-shrink-0">
                        {selectedEmails.has(emailData.email) ? (
                          <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                            <Plus size={12} className="text-primary-foreground" />
                          </div>
                        ) : (
                          <Plus size={16} />
                        )}
                      </div>
                    </div>
                    
                    {/* Professional Info */}
                    <div className="space-y-1 mb-2">
                      {emailData.department && (
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Briefcase size={12} className="mr-1 flex-shrink-0" />
                          <span className="truncate">{emailData.department}</span>
                        </div>
                      )}
                      
                      {emailData.seniority && (
                        <div className="flex items-center text-xs text-muted-foreground">
                          <User size={12} className="mr-1 flex-shrink-0" />
                          <span className="truncate">{emailData.seniority}</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Contact Details */}
                    <div className="space-y-1 border-t pt-2">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 text-xs">
                          <Mail className="text-muted-foreground" size={12} />
                          <span className="truncate font-mono" data-testid={`contact-email-${index}`} 
                                title={emailData.email}>
                            {emailData.email.includes('@no-email-access') ? 
                              'Email not available' : 
                              emailData.email}
                          </span>
                        </div>
                      </div>
                      
                      {emailData.linkedinUrl && (
                        <div className="flex items-center space-x-2 text-xs">
                          <LinkedinIcon className="text-blue-600" size={12} />
                          <a 
                            href={emailData.linkedinUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline truncate"
                            onClick={(e) => e.stopPropagation()}
                          >
                            LinkedIn
                          </a>
                        </div>
                      )}
                      
                      {emailData.confidence && (
                        <div className="flex justify-end">
                          <Badge variant="outline" className="text-xs py-0 px-1">
                            {Math.round(emailData.confidence)}% match
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}