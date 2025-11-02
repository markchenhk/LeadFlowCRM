interface HarvestCompanySearchParams {
  query?: string;
  name?: string;
  industry?: string;
  location?: string;
  employees_min?: number;
  employees_max?: number;
  founded_year?: number;
  limit?: number;
}

interface HarvestCompany {
  id: string;
  name: string;
  linkedin_url?: string;
  website?: string;
  description?: string;
  industry?: string;
  company_size?: string;
  location?: string;
  founded_year?: number;
  specialties?: string[];
  employee_count?: number;
  logo_url?: string;
}

interface HarvestCompanySearchResponse {
  results: HarvestCompany[];
  total: number;
  page: number;
  per_page: number;
}

export class HarvestService {
  private apiKey: string;
  private baseUrl = 'https://api.harvest-api.com/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async searchCompanies(params: HarvestCompanySearchParams): Promise<HarvestCompanySearchResponse> {
    const url = new URL(`${this.baseUrl}/companies/search`);
    
    if (params.query) url.searchParams.set('query', params.query);
    if (params.name) url.searchParams.set('name', params.name);
    if (params.industry) url.searchParams.set('industry', params.industry);
    if (params.location) url.searchParams.set('location', params.location);
    if (params.employees_min) url.searchParams.set('employees_min', params.employees_min.toString());
    if (params.employees_max) url.searchParams.set('employees_max', params.employees_max.toString());
    if (params.founded_year) url.searchParams.set('founded_year', params.founded_year.toString());
    if (params.limit) url.searchParams.set('limit', params.limit.toString());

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
