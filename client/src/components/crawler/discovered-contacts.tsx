import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Mail, Globe, User, Plus, X, MapPin, Building, LinkedinIcon, Briefcase, Users } from "lucide-react";
import { useState } from "react";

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
      const response = await apiRequest("POST", "/api/contacts/batch", { contacts: contactsData });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      
      // Check if any contacts need email finding
      const contactsNeedingEmails = data.filter((contact: any) => 
        !contact.email || contact.email === "Email not available" || contact.email.includes("@no-email-access")
      );
      
      if (contactsNeedingEmails.length > 0) {
        toast({
          title: "Contacts Added",
          description: `${data.length} contacts added. Finding emails for ${contactsNeedingEmails.length} contacts in the background...`,
        });
      } else {
        toast({
          title: "Contacts Added",
          description: `${data.length} contacts have been added to your CRM.`,
        });
      }
      
      // Clear selected emails
      setSelectedEmails(new Set());
    },
    onError: () => {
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

  const addSelectedContacts = () => {
    const selectedEmailData = emails.filter(emailData => 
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
      companyId: companyId || null, // Use null instead of empty string if no company
      companyName: emailData.company || null, // Include company name for auto-creation
      // Prioritize search domain over individual contact domain
      companyDomain: searchDomain || emailData.companyDomain || null,
      companyUrl: searchDomain ? `https://${searchDomain}` : (emailData.companyUrl || null),
      status: "discovered",
      isVerified: false
    }));

    addContactsMutation.mutate(contactsData);
  };

  const getInitials = (name: string | undefined, email: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return email[0].toUpperCase();
  };

  // Group contacts by company
  const getCompanyInfo = () => {
    if (emails.length === 0) return null;
    
    const firstContact = emails[0];
    return {
      name: firstContact.company || searchDomain || 'Company',
      domain: searchDomain || firstContact.companyDomain,
      industry: firstContact.industry,
      companySize: firstContact.companySize,
      location: firstContact.location
    };
  };

  const companyInfo = getCompanyInfo();

  return (
    <div className="space-y-4">
      {/* Company Information Card */}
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
            Discovered Contacts ({emails.length})
          </CardTitle>
          <div className="flex items-center space-x-2">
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
          {emails.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No email contacts discovered yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {emails.map((emailData, index) => (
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
                  {/* Compact Contact Header */}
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
                  
                  {/* Compact Professional Info */}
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
                    <div className="flex items-center space-x-2 text-xs">
                      <Mail className="text-muted-foreground" size={12} />
                      <span className="truncate font-mono" data-testid={`contact-email-${index}`} 
                            title={emailData.email}>
                        {emailData.email.includes('@no-email-access') ? 
                          'Email not available' : 
                          emailData.email}
                      </span>
                      {/* Debug info */}
                      <div className="text-xs text-muted-foreground mt-1">
                        Source: {emailData.source}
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
                          {Math.round(emailData.confidence * 100)}% match
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
