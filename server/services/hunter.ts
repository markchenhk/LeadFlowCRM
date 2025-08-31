interface HunterEmailFinderParams {
  domain: string;
  firstName: string;
  lastName: string;
  company?: string;
}

interface HunterEmailFinderResponse {
  data: {
    first_name: string;
    last_name: string;
    email: string | null;
    score: number;
    domain: string;
    accept_all: boolean;
    position: string | null;
    twitter: string | null;
    linkedin_url: string | null;
    phone_number: string | null;
    company: string;
    sources: Array<{
      domain: string;
      uri: string;
      extracted_on: string;
      last_seen_on: string;
      still_on_page: boolean;
    }>;
    verification: {
      date: string;
      status: 'valid' | 'invalid' | 'unknown' | 'accept_all';
    } | null;
  };
  meta: {
    params: {
      first_name: string;
      last_name: string;
      domain: string;
      company: string | null;
    };
  };
}

interface HunterEmailVerifierResponse {
  data: {
    status: 'valid' | 'invalid' | 'unknown' | 'accept_all';
    result: 'deliverable' | 'undeliverable' | 'risky' | 'unknown';
    score: number;
    email: string;
    regexp: boolean;
    gibberish: boolean;
    disposable: boolean;
    webmail: boolean;
    mx_records: boolean;
    smtp_server: boolean;
    smtp_check: boolean;
    accept_all: boolean;
    block: boolean;
    sources: Array<{
      domain: string;
      uri: string;
      extracted_on: string;
      last_seen_on: string;
      still_on_page: boolean;
    }>;
  };
  meta: {
    params: {
      email: string;
    };
  };
}

export class HunterService {
  private apiKey: string;
  private baseUrl = 'https://api.hunter.io/v2';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async findEmail(params: HunterEmailFinderParams): Promise<HunterEmailFinderResponse> {
    const url = new URL(`${this.baseUrl}/email-finder`);
    url.searchParams.set('domain', params.domain);
    url.searchParams.set('first_name', params.firstName);
    url.searchParams.set('last_name', params.lastName);
    url.searchParams.set('api_key', this.apiKey);
    
    if (params.company) {
      url.searchParams.set('company', params.company);
    }

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Hunter API Error: ${error.errors?.[0]?.details || response.statusText}`);
    }

    return await response.json();
  }

  async verifyEmail(email: string): Promise<HunterEmailVerifierResponse> {
    const url = new URL(`${this.baseUrl}/email-verifier`);
    url.searchParams.set('email', email);
    url.searchParams.set('api_key', this.apiKey);

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Hunter API Error: ${error.errors?.[0]?.details || response.statusText}`);
    }

    return await response.json();
  }

  async getDomainSearch(domain: string, limit: number = 10): Promise<any> {
    const url = new URL(`${this.baseUrl}/domain-search`);
    url.searchParams.set('domain', domain);
    url.searchParams.set('limit', limit.toString());
    url.searchParams.set('api_key', this.apiKey);

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Hunter API Error: ${error.errors?.[0]?.details || response.statusText}`);
    }

    return await response.json();
  }
}

export async function createHunterService(): Promise<HunterService | null> {
  // Try to get Hunter API key from service settings (not global settings)
  try {
    const { storage } = await import('../storage');
    const apiSettings = await storage.getApiServiceSettings('default-user');
    const hunterSetting = apiSettings.find(s => s.serviceName === 'hunter' && s.isEnabled);
    
    if (hunterSetting?.apiKey) {
      console.log('Hunter.io service configured and enabled');
      return new HunterService(hunterSetting.apiKey);
    }
    
    console.log('Hunter.io API key not configured or disabled');
    return null;
  } catch (error) {
    console.error('Error creating Hunter service:', error);
    return null;
  }
}