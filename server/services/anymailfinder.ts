interface AnyMailFinderEmail {
  email: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  position?: string;
  department?: string;
  confidence?: number;
  sources?: Array<{
    url: string;
    extracted_on: string;
  }>;
}

interface AnyMailFinderResponse {
  success: boolean;
  emails: AnyMailFinderEmail[];
  domain: string;
  total_emails: number;
  message?: string;
}

export class AnyMailFinderService {
  private apiKey: string;
  private baseUrl = 'https://api.anymailfinder.com/v5.0';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async findAllEmailsByDomain(domain: string): Promise<AnyMailFinderResponse> {
    const url = new URL(`${this.baseUrl}/search/company`);
    url.searchParams.set('domain', domain);
    url.searchParams.set('api_key', this.apiKey);

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`AnyMailFinder API Error: ${error.message || response.statusText}`);
    }

    const data = await response.json();
    
    // Transform response to match our interface
    return {
      success: data.success || false,
      emails: data.emails || [],
      domain: domain,
      total_emails: data.emails?.length || 0,
      message: data.message
    };
  }

  async findEmail(firstName: string, lastName: string, domain: string): Promise<AnyMailFinderEmail | null> {
    const url = new URL(`${this.baseUrl}/search/person`);
    url.searchParams.set('first_name', firstName);
    url.searchParams.set('last_name', lastName);
    url.searchParams.set('domain', domain);
    url.searchParams.set('api_key', this.apiKey);

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`AnyMailFinder API Error: ${error.message || response.statusText}`);
    }

    const data = await response.json();
    
    if (data.success && data.email) {
      return {
        email: data.email,
        firstName: firstName,
        lastName: lastName,
        name: `${firstName} ${lastName}`,
        confidence: data.confidence,
        sources: data.sources
      };
    }
    
    return null;
  }
}

export async function createAnyMailFinderService(): Promise<AnyMailFinderService | null> {
  try {
    const { storage } = await import('../storage');
    const apiSettings = await storage.getApiServiceSettings('default-user');
    const anyMailFinderSetting = apiSettings.find(s => s.serviceName === 'anymailfinder' && s.isEnabled);
    
    if (anyMailFinderSetting?.apiKey) {
      console.log('AnyMailFinder service configured and enabled');
      return new AnyMailFinderService(anyMailFinderSetting.apiKey);
    }
    
    console.log('AnyMailFinder API key not configured or disabled');
    return null;
  } catch (error) {
    console.error('Error creating AnyMailFinder service:', error);
    return null;
  }
}