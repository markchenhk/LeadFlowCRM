import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, User, Building, Target } from "lucide-react";

interface AlternativeEmail {
  email: string;
  name?: string | null;
  position?: string | null;
  department?: string | null;
  confidence?: number;
  type?: string;
}

interface EmailAlternativesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEmail: (email: string) => void;
  contactName: string;
  domain: string;
  alternatives: AlternativeEmail[];
}

export default function EmailAlternativesDialog({
  isOpen,
  onClose,
  onSelectEmail,
  contactName,
  domain,
  alternatives
}: EmailAlternativesDialogProps) {
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);

  const handleConfirm = () => {
    if (selectedEmail) {
      onSelectEmail(selectedEmail);
      onClose();
    }
  };

  const getConfidenceColor = (confidence?: number) => {
    if (!confidence) return "bg-gray-100 text-gray-800";
    if (confidence >= 80) return "bg-green-100 text-green-800";
    if (confidence >= 60) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Target className="h-5 w-5 text-primary" />
            <span>Alternative Emails Found</span>
          </DialogTitle>
          <DialogDescription>
            No specific email found for <strong>{contactName}</strong>, but we found {alternatives.length} email{alternatives.length > 1 ? 's' : ''} from the same domain ({domain}). Select one to assign to this contact:
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 max-h-96 overflow-y-auto">
          {alternatives.map((alt, index) => (
            <Card 
              key={index}
              className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
                selectedEmail === alt.email ? 'ring-2 ring-primary bg-primary/5' : ''
              }`}
              onClick={() => setSelectedEmail(alt.email)}
              data-testid={`alternative-email-${index}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <Mail className="h-4 w-4 text-primary" />
                      <span className="font-medium text-sm">{alt.email}</span>
                      {alt.confidence && (
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${getConfidenceColor(alt.confidence)}`}
                        >
                          {alt.confidence}% confidence
                        </Badge>
                      )}
                    </div>
                    
                    {alt.name && (
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-1">
                        <User className="h-3 w-3" />
                        <span>{alt.name}</span>
                      </div>
                    )}
                    
                    {alt.position && (
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-1">
                        <Building className="h-3 w-3" />
                        <span>{alt.position}</span>
                        {alt.department && <span>• {alt.department}</span>}
                      </div>
                    )}
                    
                    {alt.type && (
                      <Badge variant="outline" className="text-xs">
                        {alt.type}
                      </Badge>
                    )}
                  </div>
                  
                  {selectedEmail === alt.email && (
                    <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white"></div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-alternatives">
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={!selectedEmail}
            data-testid="button-confirm-alternative"
          >
            Assign Selected Email
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}