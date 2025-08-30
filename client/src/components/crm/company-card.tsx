import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building, Globe, Users, Calendar, MoreHorizontal } from "lucide-react";
import type { Company } from "@shared/schema";

interface CompanyCardProps {
  company: Company;
  onEdit?: (company: Company) => void;
  onDelete?: (companyId: string) => void;
}

export default function CompanyCard({ company, onEdit, onDelete }: CompanyCardProps) {
  return (
    <Card className="hover:shadow-md transition-all duration-200">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Building className="text-primary-foreground" size={16} />
            </div>
            <div>
              <CardTitle className="text-base">{company.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{company.domain}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => onDelete?.(company.id)}
          >
            <MoreHorizontal size={16} />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="space-y-2 mb-4">
          {company.description && (
            <p className="text-sm text-muted-foreground">
              {company.description}
            </p>
          )}
          
          {company.industry && (
            <div className="flex items-center space-x-2 text-sm">
              <span className="text-muted-foreground">Industry:</span>
              <span>{company.industry}</span>
            </div>
          )}
          
          <div className="flex items-center space-x-2 text-sm">
            <Globe className="text-muted-foreground" size={14} />
            <a 
              href={company.website} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary hover:underline truncate"
            >
              {company.website}
            </a>
          </div>
        </div>
        
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="flex items-center space-x-2 text-sm">
            <Users size={14} className="text-muted-foreground" />
            <span>{company.contactCount} contacts</span>
          </div>
          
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
      </CardContent>
    </Card>
  );
}
