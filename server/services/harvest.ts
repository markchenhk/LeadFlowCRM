interface HarvestCompanySearchParams {
  search?: string;
  location?: string;
  geoId?: string;
  companySize?: string;
  page?: number;
}

interface HarvestCompany {
  id: string;
  name: string;
  industries?: string;
  location?: {
    linkedinText?: string;
  };
  followers?: string;
  staffCount?: string;
  tagline?: string;
  website?: string;
  companyUrl?: string;
  logo?: string;
}

interface HarvestCompanySearchResponse {
  elements: HarvestCompany[];
  paging?: {
    total: number;
    count: number;
    start: number;
  };
}

export class HarvestService {
  private apiKey: string;
  private baseUrl = 'https://api.harvest-api.com';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async searchCompanies(params: HarvestCompanySearchParams): Promise<HarvestCompanySearchResponse> {
    const url = new URL(`${this.baseUrl}/linkedin/company-search`);
    
    if (params.search) url.searchParams.set('search', params.search);
    if (params.location) url.searchParams.set('location', params.location);
    if (params.geoId) url.searchParams.set('geoId', params.geoId);
    if (params.companySize) url.searchParams.set('companySize', params.companySize);
    if (params.page) url.searchParams.set('page', params.page.toString());

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'X-API-Key': this.apiKey,
      }
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(`Harvest API Error: ${error.message || response.statusText}`);
    }

    return await response.json();
  }

  async getCompanyProfile(companyId: string): Promise<HarvestCompany> {
    const url = new URL(`${this.baseUrl}/companies/${companyId}`);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(`Harvest API Error: ${error.message || response.statusText}`);
    }

    return await response.json();
  }

  async searchPosts(params: { keywords?: string; author?: string; limit?: number; page?: number }): Promise<any> {
    const url = new URL(`${this.baseUrl}/linkedin/post-search`);
    
    if (params.keywords) url.searchParams.set('keywords', params.keywords);
    if (params.author) url.searchParams.set('author', params.author);
    if (params.limit) url.searchParams.set('limit', params.limit.toString());
    if (params.page) url.searchParams.set('page', params.page.toString());

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'X-API-Key': this.apiKey,
      }
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(`Harvest API Error: ${error.message || response.statusText}`);
    }

    return await response.json();
  }
}

export async function createHarvestService(userId?: string): Promise<HarvestService | null> {
  try {
    const { storage } = await import('../storage');
    
    if (userId) {
      const apiSettings = await storage.getApiServiceSetting(userId, 'harvest');
      if (apiSettings?.apiKey && apiSettings.isEnabled) {
        console.log('Harvest API service configured and enabled for user:', userId);
        return new HarvestService(apiSettings.apiKey);
      }
    }
    
    const adminSettings = await storage.getAdminApiServiceSettings();
    const harvestSetting = adminSettings.find(s => s.serviceName === 'harvest' && s.isEnabled);
    
    if (harvestSetting?.apiKey) {
      console.log('Harvest API service configured and enabled (admin)');
      return new HarvestService(harvestSetting.apiKey);
    }
    
    console.log('Harvest API key not configured or disabled');
    return null;
  } catch (error) {
    console.error('Error creating Harvest service:', error);
    return null;
  }
}
