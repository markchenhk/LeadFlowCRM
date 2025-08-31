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
      
      toast({
        title: "Contacts Added",
        description: `${data.length} contacts have been added to your CRM.`,
      });
      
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

  return (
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {emails.map((emailData, index) => (
              <div
                key={`${emailData.email}-${index}`}
                className={`contact-card rounded-lg p-4 border transition-all duration-200 cursor-pointer ${
                  selectedEmails.has(emailData.email)
                    ? 'border-primary bg-primary/5'
                    : 'border-border bg-accent hover:shadow-md'
                }`}
                onClick={() => toggleEmailSelection(emailData.email)}
                data-testid={`discovered-contact-${index}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3 flex-1">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-primary-foreground font-medium text-sm">
                        {getInitials(emailData.name, emailData.email)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm mb-1 truncate" data-testid={`contact-name-${index}`}>
                        {emailData.name || emailData.email.split('@')[0]}
                      </h4>
                      {emailData.title && (
                        <p className="text-xs text-primary font-medium truncate" data-testid={`contact-title-${index}`}>
                          {emailData.title}
                        </p>
                      )}
                      {emailData.company && (
                        <p className="text-xs text-muted-foreground truncate">
                          {emailData.company}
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
                
                {/* Professional Details */}
                <div className="space-y-2 mb-3">
                  {emailData.headline && (
                    <p className="text-xs text-muted-foreground italic leading-relaxed">
                      "{emailData.headline}"
                    </p>
                  )}
                  
                  <div className="grid grid-cols-1 gap-1">
                    {emailData.location && (
                      <div className="flex items-center text-xs text-muted-foreground">
                        <MapPin size={12} className="mr-1 flex-shrink-0" />
                        <span className="truncate">{emailData.location}</span>
                      </div>
                    )}
                    
                    {emailData.department && (
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Briefcase size={12} className="mr-1 flex-shrink-0" />
                        <span className="truncate">{emailData.department}</span>
                      </div>
                    )}
                    
                    {emailData.industry && (
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Building size={12} className="mr-1 flex-shrink-0" />
                        <span className="truncate">{emailData.industry}</span>
                      </div>
                    )}
                    
                    {emailData.companySize && (
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Users size={12} className="mr-1 flex-shrink-0" />
                        <span className="truncate">{emailData.companySize} employees</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2 border-t pt-3">
                  <div className="flex items-center space-x-2 text-xs">
                    <Mail className="text-muted-foreground" size={12} />
                    <span className="truncate font-mono" data-testid={`contact-email-${index}`} 
                          title={emailData.email}>
                      {emailData.email.includes('@no-email-access') ? 
                        'Email not available (upgrade needed)' : 
                        emailData.email}
                    </span>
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
                        View LinkedIn Profile
                      </a>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-1">
                      <Globe className="text-muted-foreground" size={10} />
                      <span className="text-muted-foreground">
                        {emailData.source}
                      </span>
                    </div>
                    {emailData.confidence && (
                      <Badge variant="outline" className="text-xs py-0 px-1">
                        {Math.round(emailData.confidence * 100)}% match
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
