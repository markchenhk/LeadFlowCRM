import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Building, Mail, Plus, Briefcase, User, Users, MapPin, LinkedinIcon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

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

interface DiscoveredContactsProps {
  emails: DiscoveredEmail[];
  sessionId: string;
  companyId: string;
  searchDomain?: string | null;
}

export default function DiscoveredContacts({ emails, sessionId, companyId, searchDomain }: DiscoveredContactsProps) {
  const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set());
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
      companyName: companyInfo?.name || emailData.company || null,
      companyDomain: searchDomain || emailData.companyDomain || null,
      companyUrl: searchDomain ? `https://${searchDomain}` : (emailData.companyUrl || null),
      location: companyInfo?.location || emailData.location || null,
      industry: companyInfo?.industry || emailData.industry || null,
      companySize: companyInfo?.companySize || emailData.companySize || null,
      status: "discovered",
      isVerified: false
    }));

    addContactsMutation.mutate(contactsData);
  };

  const getInitials = (name: string | undefined, email: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return email.slice(0, 2).toUpperCase();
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
          <CardContent className="p-4">
            <div className="flex items-start space-x-4">
              <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
                <Building className="text-primary-foreground" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold">{companyInfo.name}</h3>
                {companyInfo.domain && (
                  <p className="text-sm text-muted-foreground">{companyInfo.domain}</p>
                )}
                <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                  {companyInfo.industry && (
                    <div className="flex items-center space-x-1">
                      <Building size={14} />
                      <span>{companyInfo.industry}</span>
                    </div>
                  )}
                  {companyInfo.companySize && (
                    <div className="flex items-center space-x-1">
                      <Users size={14} />
                      <span>{companyInfo.companySize} employees</span>
                    </div>
                  )}
                  {companyInfo.location && (
                    <div className="flex items-center space-x-1">
                      <MapPin size={14} />
                      <span>{companyInfo.location}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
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
              {/* Sources Summary */}
              <div className="mb-4 p-3 bg-muted/30 rounded-lg">
                <h4 className="font-semibold text-sm mb-2">Email Sources Found:</h4>
                <div className="flex gap-4 text-xs">
                  {Object.entries(emailsBySource).map(([source, sourceEmails]) => (
                    <div key={source} className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-primary"></div>
                      <span className="font-medium">{source.replace('anymailfinder', 'AnyMailFinder')}: {sourceEmails.length} contacts</span>
                    </div>
                  ))}
                </div>
                {companyDataEntries.length > 0 && (
                  <div className="text-xs text-muted-foreground mt-2 p-2 bg-blue-50 dark:bg-blue-950 rounded border">
                    <strong>Company data enriched by Pubrio</strong> - Industry, size, and location information added
                  </div>
                )}
              </div>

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