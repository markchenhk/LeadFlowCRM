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

  async checkDomainExists(domain: string): Promise<OdooPartnerCheck> {
    try {
      const uid = await this.authenticate();

      const response = await axios.post(`${this.config.url}/web/dataset/call_kw`, {
        jsonrpc: '2.0',
        method: 'call',
        params: {
          model: 'res.partner',
          method: 'search_read',
          args: [[['website', 'ilike', domain]]],
          kwargs: {
            fields: ['id', 'name', 'website'],
            limit: 1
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
        return {
          domain,
          existsInOdoo: true,
          partnerId: partners[0].id,
          partnerName: partners[0].name
        };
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
