import { ApiServiceSettings } from "@shared/schema";

export interface EmailContact {
  email: string;
  name?: string;
  title?: string;
  department?: string;
  confidence?: number;
  source?: string;
  linkedinUrl?: string;
  location?: string;
  company?: string;
  companySize?: string;
  industry?: string;
  seniority?: string;
  headline?: string;
  companyDomain?: string;
  companyUrl?: string;
  companyLocation?: string;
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
  abstract discoverEmailsWithFilters(filters: any): Promise<EmailDiscoveryResult>;
  abstract validateApiKey(): Promise<boolean>;
  abstract getServiceInfo(): {
    name: string;
    description: string;
    website: string;
    features: string[];
  };
}

export class PubrioService extends EmailDiscoveryService {
  getServiceInfo() {
    return {
      name: "Pubrio",
      description: "Find company information and business details from company domains",
      website: "https://pubrio.com",
      features: [
        "Company data enrichment",
        "Industry information", 
        "Company size details",
        "Business location data"
      ]
    };
  }

  async validateApiKey(): Promise<boolean> {
    try {
      if (!this.settings.apiKey) {
        return false;
      }
      
      // Pubrio uses the 'pubrio-api-key' header for authentication
      const response = await fetch(`${this.settings.baseUrl}/auth/validate`, {
        headers: {
          'pubrio-api-key': this.settings.apiKey,
          'Content-Type': 'application/json'
        }
      });
      return response.ok;
    } catch (error) {
      console.error('Pubrio API key validation failed:', error);
      return false;
    }
  }

  async discoverEmails(domain: string): Promise<EmailDiscoveryResult> {
    return this.discoverEmailsWithFilters({ company_domain: domain });
  }

  async discoverEmailsWithFilters(filters: any): Promise<EmailDiscoveryResult> {
    try {
      if (!this.settings.apiKey) {
        return {
          contacts: [],
          requestsUsed: 0,
          source: 'pubrio',
          success: false,
          error: 'API key not configured'
        };
      }

      // Convert our filter format to Pubrio's expected format
      const pubrioFilters: any = {};
      
      if (filters.company_domain) {
        pubrioFilters.company_domain = filters.company_domain;
      }
      if (filters.job_title) {
        pubrioFilters.job_title = filters.job_title;
      }
      if (filters.location) {
        pubrioFilters.location = filters.location;
      }
      if (filters.company_name) {
        pubrioFilters.company_name = filters.company_name;
      }
      if (filters.department) {
        pubrioFilters.department = filters.department;
      }
      if (filters.seniority) {
        pubrioFilters.seniority = filters.seniority;
      }

      // Pubrio uses the 'pubrio-api-key' header for authentication
      const response = await fetch(`${this.settings.baseUrl}/people/search`, {
        method: 'POST',
        headers: {
          'pubrio-api-key': this.settings.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          profile_id: 123, // Required field as per documentation
          domains: filters.company_domain ? [filters.company_domain] : [],
          people_titles: filters.job_title ? [filters.job_title] : undefined,
          people_locations: filters.location ? [filters.location] : undefined,
          departments: filters.department ? [filters.department] : undefined,
          management_levels: filters.seniority ? [filters.seniority] : undefined,
          search_term: filters.company_name || undefined,
          per_page: 25,
          page: 1
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          contacts: [],
          requestsUsed: 1,
          source: 'pubrio',
          success: false,
          error: `API Error: ${response.status} - ${errorText}`
        };
      }

      const data = await response.json();
      console.log('Pubrio API Response Summary:', {
        total_entries: data.data?.pagination?.total_entries,
        returned_count: data.data?.peoples?.length,
        first_person_sample: data.data?.peoples?.[0] ? {
          name: data.data.peoples[0].name || data.data.peoples[0].first_name + ' ' + data.data.peoples[0].last_name,
          email: data.data.peoples[0].emails,
          contacts: data.data.peoples[0].contacts,
          title: data.data.peoples[0].title,
          company_data: data.data.peoples[0].company || 'No company data'
        } : 'No people returned'
      });
      
      // Pubrio response format (based on actual API response)
      let contacts: EmailContact[] = [];
      
      if (data.data && data.data.peoples && Array.isArray(data.data.peoples)) {
        // Log first person to debug email availability and company data structure
        if (data.data.peoples.length > 0) {
          console.log('Full person object structure:', JSON.stringify(data.data.peoples[0], null, 2));
          console.log('Company data structure:', JSON.stringify(data.data.peoples[0].company, null, 2));
          console.log('Available location fields:', {
            company_country: data.data.peoples[0].company?.country,
            company_location: data.data.peoples[0].company?.location,
            person_location: data.data.peoples[0].location,
            person_city: data.data.peoples[0].city,
            person_state: data.data.peoples[0].state
          });
        }

        // Extract unique company information only (no contact persons)
        const companyData = new Map();
        
        data.data.peoples.forEach((item: any) => {
          if (item.company && item.company.domain) {
            const domain = item.company.domain;
            if (!companyData.has(domain)) {
              companyData.set(domain, {
                email: `company-info@${domain}`, // Placeholder for company data
                name: item.company.company_name || `Company at ${domain}`,
                title: "Company Information",
                department: "Company Data",
                confidence: 95,
                linkedinUrl: null,
                location: item.company?.country || item.company?.location || null,
                company: item.company?.company_name,
                companySize: item.company?.company_size_printed,
                industry: item.company?.industry,
                seniority: null,
                headline: `Business information for ${item.company.company_name}`,
                source: 'pubrio API',
                companyDomain: item.company?.domain,
                companyUrl: item.company?.company_url,
                companyLocation: item.company?.country || item.company?.location || null
              });
            }
          }
        });
        
        contacts = Array.from(companyData.values());

        console.log(`API returned ${data.data.peoples.length} people, extracted ${contacts.length} unique company records`);
      } else {
        console.log('Unexpected Pubrio response format:', data);
      }

      return {
        contacts,
        requestsUsed: 1,
        source: 'pubrio',
        success: true
      };
    } catch (error) {
      console.error('Pubrio email discovery error:', error);
      return {
        contacts: [],
        requestsUsed: 1,
        source: 'pubrio',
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
    return this.discoverEmailsWithFilters({ domain });
  }

  async discoverEmailsWithFilters(filters: any): Promise<EmailDiscoveryResult> {
    try {
      if (!this.settings.apiKey) {
        return {
          contacts: [],
          requestsUsed: 0,
          source: 'hunter',
          success: false,
          error: 'API key not configured'
        };
      }

      let url = `${this.settings.baseUrl}`;
      const params = new URLSearchParams({
        api_key: this.settings.apiKey,
        limit: '50'
      });

      // Hunter.io supports different endpoints for different search types
      if (filters.domain || filters.company_domain) {
        // Domain search
        const domain = filters.domain || filters.company_domain;
        console.log(`Hunter: Starting domain search for ${domain}`);
        url += '/domain-search';
        params.append('domain', domain);
      } else {
        // Hunter.io doesn't support complex people search like Pubrio
        // For now, return empty results with a message
        return {
          contacts: [],
          requestsUsed: 0,
          source: 'hunter',
          success: false,
          error: 'Hunter.io does not support advanced people search filters. Use domain search instead.'
        };
      }

      const response = await fetch(`${url}?${params.toString()}`);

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

export class AnyMailFinderService extends EmailDiscoveryService {
  getServiceInfo() {
    return {
      name: "AnyMailFinder",
      description: "Find all emails from company domains with high accuracy",
      website: "https://anymailfinder.com",
      features: [
        "Company domain email discovery",
        "Individual email finding",
        "Email verification",
        "Bulk email search"
      ]
    };
  }

  async validateApiKey(): Promise<boolean> {
    try {
      if (!this.settings.apiKey) {
        return false;
      }
      
      // Test with the new v5.1 API
      const response = await fetch(`${this.settings.baseUrl}/v5.1/find-email/company`, {
        method: 'POST',
        headers: {
          'Authorization': this.settings.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          domain: 'example.com'
        })
      });
      
      // Even if example.com returns no results, a 200 status means the API key is valid
      return response.status === 200 || response.status === 402; // 402 = payment needed but key is valid
    } catch (error) {
      console.error('AnyMailFinder API key validation failed:', error);
      return false;
    }
  }

  async discoverEmails(domain: string): Promise<EmailDiscoveryResult> {
    try {
      console.log(`AnyMailFinder: Making API call for domain ${domain}`);
      
      // Use the correct v5.1 API endpoint
      const url = `${this.settings.baseUrl}/v5.1/find-email/company`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': this.settings.apiKey!,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          domain: domain,
          email_type: 'any' // Get both generic and personal emails
        })
      });

      console.log(`AnyMailFinder: API URL: ${url}`);
      console.log(`AnyMailFinder: Response status: ${response.status}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`AnyMailFinder: Error response:`, errorText);
        throw new Error(`AnyMailFinder API Error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log(`AnyMailFinder: API response:`, JSON.stringify(data, null, 2));
      
      // New API returns emails array directly
      const emails = data.emails || [];
      const contacts: EmailContact[] = emails.map((email: string, index: number) => ({
        email: email,
        name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
        title: undefined,
        department: undefined,
        confidence: data.email_status === 'valid' ? 95 : data.email_status === 'risky' ? 70 : 50,
        source: `AnyMailFinder - ${domain}`,
        companyDomain: domain
      }));

      return {
        contacts,
        requestsUsed: 1,
        source: 'anymailfinder',
        success: true
      };
    } catch (error) {
      console.error('AnyMailFinder discovery error:', error);
      return {
        contacts: [],
        requestsUsed: 1,
        source: 'anymailfinder',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async discoverEmailsWithFilters(filters: any): Promise<EmailDiscoveryResult> {
    // AnyMailFinder doesn't support advanced filters, so we'll use domain search
    const domain = filters.domain || filters.company_domain;
    if (domain) {
      console.log(`AnyMailFinder: Starting domain search for ${domain}`);
      return this.discoverEmails(domain);
    }
    
    console.log('AnyMailFinder: No domain provided in filters:', filters);
    return {
      contacts: [],
      requestsUsed: 0,
      source: 'anymailfinder',
      success: false,
      error: 'Domain is required for AnyMailFinder'
    };
  }
}

export class ApolloService extends EmailDiscoveryService {
  getServiceInfo() {
    return {
      name: "Apollo.io",
      description: "B2B contact database for finding verified business emails",
      website: "https://apollo.io",
      features: [
        "People search by company domain",
        "Contact enrichment",
        "Email verification",
        "Job title and department filters",
        "Direct dial phone numbers"
      ]
    };
  }

  async validateApiKey(): Promise<boolean> {
    try {
      if (!this.settings.apiKey) {
        return false;
      }
      
      // Test API key with a simple search
      const response = await fetch('https://api.apollo.io/v1/people/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          'X-Api-Key': this.settings.apiKey
        },
        body: JSON.stringify({
          page: 1,
          per_page: 1,
          organization_domains: ['example.com']
        })
      });
      
      return response.ok;
    } catch (error) {
      console.error('Apollo.io API key validation failed:', error);
      return false;
    }
  }

  async discoverEmails(domain: string): Promise<EmailDiscoveryResult> {
    return this.discoverEmailsWithFilters({ company_domain: domain });
  }

  async discoverEmailsWithFilters(filters: any): Promise<EmailDiscoveryResult> {
    try {
      if (!this.settings.apiKey) {
        return {
          contacts: [],
          requestsUsed: 0,
          source: 'apollo',
          success: false,
          error: 'API key not configured'
        };
      }

      const domain = filters.domain || filters.company_domain;
      if (!domain) {
        return {
          contacts: [],
          requestsUsed: 0,
          source: 'apollo',
          success: false,
          error: 'Domain is required for Apollo.io search'
        };
      }

      console.log(`Apollo.io: Starting people search for domain ${domain}`);

      // Build Apollo.io API request
      const requestBody: any = {
        page: 1,
        per_page: 50,
        organization_domains: [domain]
      };

      // Add optional filters
      if (filters.job_title) {
        requestBody.person_titles = [filters.job_title];
      }
      if (filters.location) {
        requestBody.person_locations = [filters.location];
      }
      if (filters.seniority) {
        requestBody.person_seniorities = [filters.seniority];
      }

      const response = await fetch('https://api.apollo.io/v1/people/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          'X-Api-Key': this.settings.apiKey
        },
        body: JSON.stringify(requestBody)
      });

      console.log(`Apollo.io: Response status: ${response.status}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Apollo.io: Error response:`, errorText);
        return {
          contacts: [],
          requestsUsed: 1,
          source: 'apollo',
          success: false,
          error: `API Error: ${response.status} - ${errorText}`
        };
      }

      const data = await response.json();
      console.log(`Apollo.io: Found ${data.people?.length || 0} contacts`);

      // Parse Apollo.io response
      const contacts: EmailContact[] = (data.people || [])
        .filter((person: any) => person.email) // Only include people with emails
        .map((person: any) => ({
          email: person.email,
          name: person.name || (person.first_name && person.last_name ? `${person.first_name} ${person.last_name}` : undefined),
          title: person.title,
          department: person.departments?.[0],
          confidence: person.email_status === 'verified' ? 95 : 75,
          source: 'apollo',
          linkedinUrl: person.linkedin_url,
          location: person.city && person.state ? `${person.city}, ${person.state}` : person.city || person.state,
          company: person.organization?.name,
          companySize: person.organization?.estimated_num_employees?.toString(),
          industry: person.organization?.industry,
          seniority: person.seniority,
          companyDomain: domain,
          companyUrl: person.organization?.website_url
        }));

      return {
        contacts,
        requestsUsed: 1,
        source: 'apollo',
        success: true
      };
    } catch (error) {
      console.error('Apollo.io email discovery error:', error);
      return {
        contacts: [],
        requestsUsed: 1,
        source: 'apollo',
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
    return this.discoverEmailsWithFilters({ company_domain: domain }, serviceSettings);
  }

  async discoverEmailsWithFilters(
    filters: any,
    serviceSettings: ApiServiceSettings[]
  ): Promise<EmailDiscoveryResult[]> {
    const results: EmailDiscoveryResult[] = [];
    
    for (const setting of serviceSettings.filter(s => s.isEnabled)) {
      let service: EmailDiscoveryService | undefined;
      
      switch (setting.serviceName) {
        case 'pubrio':
          service = new PubrioService(setting);
          break;
        case 'hunter':
          service = new HunterService(setting);
          break;
        case 'anymailfinder':
          service = new AnyMailFinderService(setting);
          break;
        case 'apollo':
          service = new ApolloService(setting);
          break;
        default:
          console.warn(`Unknown service: ${setting.serviceName}`);
          continue;
      }
      
      try {
        const result = await service.discoverEmailsWithFilters(filters);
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
      new PubrioService({} as ApiServiceSettings).getServiceInfo(),
      new HunterService({} as ApiServiceSettings).getServiceInfo(),
      new AnyMailFinderService({} as ApiServiceSettings).getServiceInfo(),
      new ApolloService({} as ApiServiceSettings).getServiceInfo()
    ];
  }
}