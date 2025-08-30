import { ApiServiceSettings } from "@shared/schema";

export interface EmailContact {
  email: string;
  name?: string;
  title?: string;
  department?: string;
  confidence?: number;
  source?: string;
}

export interface EmailDiscoveryResult {
  contacts: EmailContact[];
  requestsUsed: number;
  source: string;
  success: boolean;
  error?: string;
}

export abstract class EmailDiscoveryService {
  protected settings: ApiServiceSettings;

  constructor(settings: ApiServiceSettings) {
    this.settings = settings;
  }

  abstract discoverEmails(domain: string): Promise<EmailDiscoveryResult>;
  abstract validateApiKey(): Promise<boolean>;
  abstract getServiceInfo(): {
    name: string;
    description: string;
    website: string;
    features: string[];
  };
}

export class PublrioService extends EmailDiscoveryService {
  getServiceInfo() {
    return {
      name: "Publrio",
      description: "Find verified email addresses and contact information from company domains",
      website: "https://publrio.com",
      features: [
        "Domain-based email discovery",
        "Email verification",
        "Contact enrichment",
        "Bulk processing"
      ]
    };
  }

  async validateApiKey(): Promise<boolean> {
    try {
      const response = await fetch(`${this.settings.baseUrl}/account`, {
        headers: {
          'Authorization': `Bearer ${this.settings.apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      return response.ok;
    } catch (error) {
      console.error('Publrio API key validation failed:', error);
      return false;
    }
  }

  async discoverEmails(domain: string): Promise<EmailDiscoveryResult> {
    try {
      const response = await fetch(`${this.settings.baseUrl}/domain-search`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.settings.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          domain: domain,
          limit: 50 // Configurable limit
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          contacts: [],
          requestsUsed: 1,
          source: 'publrio',
          success: false,
          error: `API Error: ${response.status} - ${errorText}`
        };
      }

      const data = await response.json();
      
      const contacts: EmailContact[] = (data.emails || []).map((item: any) => ({
        email: item.email,
        name: item.first_name && item.last_name ? `${item.first_name} ${item.last_name}` : undefined,
        title: item.position,
        department: item.department,
        confidence: item.confidence,
        source: 'publrio'
      }));

      return {
        contacts,
        requestsUsed: 1,
        source: 'publrio',
        success: true
      };
    } catch (error) {
      console.error('Publrio email discovery error:', error);
      return {
        contacts: [],
        requestsUsed: 1,
        source: 'publrio',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

export class HunterService extends EmailDiscoveryService {
  getServiceInfo() {
    return {
      name: "Hunter.io",
      description: "Professional email finder and verifier for businesses",
      website: "https://hunter.io",
      features: [
        "Domain search",
        "Email finder",
        "Email verification", 
        "Bulk operations",
        "API rate limiting"
      ]
    };
  }

  async validateApiKey(): Promise<boolean> {
    try {
      const response = await fetch(`${this.settings.baseUrl}/account?api_key=${this.settings.apiKey}`);
      const data = await response.json();
      return response.ok && data.data;
    } catch (error) {
      console.error('Hunter.io API key validation failed:', error);
      return false;
    }
  }

  async discoverEmails(domain: string): Promise<EmailDiscoveryResult> {
    try {
      const response = await fetch(
        `${this.settings.baseUrl}/domain-search?domain=${encodeURIComponent(domain)}&api_key=${this.settings.apiKey}&limit=50`
      );

      if (!response.ok) {
        const errorText = await response.text();
        return {
          contacts: [],
          requestsUsed: 1,
          source: 'hunter',
          success: false,
          error: `API Error: ${response.status} - ${errorText}`
        };
      }

      const data = await response.json();
      
      if (data.errors) {
        return {
          contacts: [],
          requestsUsed: 1,
          source: 'hunter',
          success: false,
          error: data.errors[0]?.details || 'Unknown API error'
        };
      }

      const contacts: EmailContact[] = (data.data?.emails || []).map((item: any) => ({
        email: item.value,
        name: item.first_name && item.last_name ? `${item.first_name} ${item.last_name}` : undefined,
        title: item.position,
        department: item.department,
        confidence: item.confidence,
        source: 'hunter'
      }));

      return {
        contacts,
        requestsUsed: 1,
        source: 'hunter',
        success: true
      };
    } catch (error) {
      console.error('Hunter.io email discovery error:', error);
      return {
        contacts: [],
        requestsUsed: 1,
        source: 'hunter',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

export class EmailDiscoveryManager {
  private services: Map<string, EmailDiscoveryService> = new Map();

  registerService(name: string, service: EmailDiscoveryService) {
    this.services.set(name, service);
  }

  async discoverEmailsFromDomain(
    domain: string, 
    serviceSettings: ApiServiceSettings[]
  ): Promise<EmailDiscoveryResult[]> {
    const results: EmailDiscoveryResult[] = [];
    
    for (const setting of serviceSettings.filter(s => s.isEnabled)) {
      let service: EmailDiscoveryService | undefined;
      
      switch (setting.serviceName) {
        case 'publrio':
          service = new PublrioService(setting);
          break;
        case 'hunter':
          service = new HunterService(setting);
          break;
        default:
          console.warn(`Unknown service: ${setting.serviceName}`);
          continue;
      }
      
      try {
        const result = await service.discoverEmails(domain);
        results.push(result);
      } catch (error) {
        console.error(`Error with ${setting.serviceName}:`, error);
        results.push({
          contacts: [],
          requestsUsed: 1,
          source: setting.serviceName,
          success: false,
          error: error instanceof Error ? error.message : 'Service error'
        });
      }
    }
    
    return results;
  }

  getAvailableServices(): Array<{
    name: string;
    description: string;
    website: string;
    features: string[];
  }> {
    return [
      new PublrioService({} as ApiServiceSettings).getServiceInfo(),
      new HunterService({} as ApiServiceSettings).getServiceInfo()
    ];
  }
}