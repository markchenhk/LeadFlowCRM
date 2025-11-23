import axios from 'axios';

export interface OdooConfig {
  url: string;
  database: string;
  username: string;
  apiKey: string;
}

export interface OdooPartnerCheck {
  domain: string;
  existsInOdoo: boolean;
  partnerId?: number;
  partnerName?: string;
}

export class OdooService {
  private config: OdooConfig;

  constructor(config: OdooConfig) {
    this.config = config;
  }

  private async authenticate(): Promise<number> {
    try {
      const response = await axios.post(`${this.config.url}/web/session/authenticate`, {
        jsonrpc: '2.0',
        method: 'call',
        params: {
          db: this.config.database,
          login: this.config.username,
          password: this.config.apiKey
        }
      });

      if (response.data.error) {
        throw new Error(`Odoo authentication failed: ${response.data.error.message}`);
      }

      return response.data.result.uid;
    } catch (error) {
      console.error('Odoo authentication error:', error);
      throw error;
    }
  }

  private normalizeDomain(url: string): string {
    if (!url) return '';
    
    let normalized = url.toLowerCase().trim();
    
    // Remove protocol
    normalized = normalized.replace(/^https?:\/\//, '');
    
    // Remove www.
    normalized = normalized.replace(/^www\./, '');
    
    // Remove trailing slash
    normalized = normalized.replace(/\/$/, '');
    
    // Remove any path or query string, keep only domain
    normalized = normalized.split('/')[0];
    normalized = normalized.split('?')[0];
    
    return normalized;
  }

  async checkDomainExists(domain: string): Promise<OdooPartnerCheck> {
    try {
      const uid = await this.authenticate();
      
      const normalizedDomain = this.normalizeDomain(domain);
      
      if (!normalizedDomain) {
        return {
          domain,
          existsInOdoo: false
        };
      }

      // Search for companies (is_company = True) with matching website
      const response = await axios.post(`${this.config.url}/web/dataset/call_kw`, {
        jsonrpc: '2.0',
        method: 'call',
        params: {
          model: 'res.partner',
          method: 'search_read',
          args: [[
            ['is_company', '=', true],
            ['website', '!=', false]
          ]],
          kwargs: {
            fields: ['id', 'name', 'website'],
            limit: 1000
          }
        }
      });

      if (response.data.error) {
        console.error('Odoo search error:', response.data.error);
        return {
          domain,
          existsInOdoo: false
        };
      }

      const partners = response.data.result;
      
      if (partners && partners.length > 0) {
        // Check if any partner's normalized website matches the normalized domain
        const matchingPartner = partners.find((partner: any) => {
          if (!partner.website) return false;
          const partnerDomain = this.normalizeDomain(partner.website);
          return partnerDomain === normalizedDomain;
        });
        
        if (matchingPartner) {
          return {
            domain,
            existsInOdoo: true,
            partnerId: matchingPartner.id,
            partnerName: matchingPartner.name
          };
        }
      }

      return {
        domain,
        existsInOdoo: false
      };
    } catch (error) {
      console.error(`Error checking domain ${domain} in Odoo:`, error);
      return {
        domain,
        existsInOdoo: false
      };
    }
  }

  async batchCheckDomains(domains: string[]): Promise<Map<string, OdooPartnerCheck>> {
    const results = new Map<string, OdooPartnerCheck>();
    
    const batchSize = 5;
    for (let i = 0; i < domains.length; i += batchSize) {
      const batch = domains.slice(i, i + batchSize);
      const batchPromises = batch.map(domain => this.checkDomainExists(domain));
      
      const batchResults = await Promise.all(batchPromises);
      batchResults.forEach(result => {
        results.set(result.domain, result);
      });
      
      if (i + batchSize < domains.length) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }
    
    return results;
  }
}
