import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Mail, Globe, User, Plus, X } from "lucide-react";
import { useState } from "react";

interface DiscoveredEmail {
  email: string;
  source: string;
  name?: string;
  title?: string;
}

interface DiscoveredContactsProps {
  emails: DiscoveredEmail[];
  sessionId: string;
}

export default function DiscoveredContacts({ emails, sessionId }: DiscoveredContactsProps) {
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

    // We need to get the company ID from the crawl session
    // For now, we'll assume the first company in the list
    // In a real implementation, this should come from the crawl session
    const contactsData = selectedEmailData.map(emailData => ({
      email: emailData.email,
      name: emailData.name || null,
      title: emailData.title || null,
      source: emailData.source,
      companyId: "placeholder-company-id", // This should come from crawl session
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
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-primary-foreground font-medium text-sm">
                        {getInitials(emailData.name, emailData.email)}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-medium" data-testid={`contact-name-${index}`}>
                        {emailData.name || emailData.email.split('@')[0]}
                      </h4>
                      {emailData.title && (
                        <p className="text-sm text-muted-foreground" data-testid={`contact-title-${index}`}>
                          {emailData.title}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-muted-foreground">
                    {selectedEmails.has(emailData.email) ? (
                      <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                        <Plus size={12} className="text-primary-foreground" />
                      </div>
                    ) : (
                      <Plus size={16} />
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <Mail className="text-muted-foreground" size={14} />
                    <span className="truncate" data-testid={`contact-email-${index}`}>
                      {emailData.email}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Globe className="text-muted-foreground" size={14} />
                    <span className="text-muted-foreground truncate" data-testid={`contact-source-${index}`}>
                      Found on: {emailData.source.split('/').pop() || emailData.source}
                    </span>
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
