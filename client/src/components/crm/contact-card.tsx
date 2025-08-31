import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mail, Building, User, Phone, Globe } from "lucide-react";
import type { Contact, Company } from "@shared/schema";

interface ContactCardProps {
  contact: Contact & { company: Company };
  onStatusChange?: (contactId: string, status: string) => void;
  onDelete?: (contactId: string) => void;
}

export default function ContactCard({ contact, onStatusChange, onDelete }: ContactCardProps) {
  const getInitials = () => {
    if (contact.name) {
      return contact.name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return contact.email[0].toUpperCase();
  };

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

  return (
    <Card className="contact-card hover:shadow-md transition-all duration-200">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <span className="text-primary-foreground font-medium text-sm">
                {getInitials()}
              </span>
            </div>
            <div>
              <h4 className="font-medium">
                {contact.name || contact.email.split('@')[0]}
              </h4>
              {contact.title && (
                <p className="text-sm text-muted-foreground">
                  {contact.title}
                </p>
              )}
            </div>
          </div>
          <Badge 
            variant={getStatusBadgeVariant(getContactStatus(contact))}
            className={getContactStatus(contact) === "email" ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900 dark:text-green-100" : ""}
          >
            {getContactStatus(contact)}
          </Badge>
        </div>
        
        <div className="space-y-2 mb-4">
          <div className="flex items-center space-x-2 text-sm">
            <Mail className="text-muted-foreground" size={14} />
            <span className="truncate">{contact.email}</span>
          </div>
          
          <div className="flex items-center space-x-2 text-sm">
            <Building className="text-muted-foreground" size={14} />
            <span className="truncate">{contact.company.name}</span>
          </div>
          
          {contact.phone && (
            <div className="flex items-center space-x-2 text-sm">
              <Phone className="text-muted-foreground" size={14} />
              <span>{contact.phone}</span>
            </div>
          )}
          
          {contact.source && getContactStatus(contact) === "discovered" && (
            <div className="flex items-center space-x-2 text-sm">
              <Globe className="text-muted-foreground" size={14} />
              <span className="text-muted-foreground truncate">
                Found on: {contact.source.split('/').pop() || contact.source}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
