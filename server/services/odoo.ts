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

  private async authenticate(): Promise<{ uid: number; session_id: string }> {
    try {
      // Normalize URL (ensure no trailing slash)
      const baseUrl = this.config.url.replace(/\/$/, '');
      
      console.log(`🔐 Attempting Odoo authentication via XML-RPC...`);
      console.log(`   URL: ${baseUrl}`);
      console.log(`   Database: ${this.config.database}`);
      console.log(`   Username: ${this.config.username}`);
      console.log(`   Password length: ${this.config.apiKey?.length || 0} chars`);
      
      // Use XML-RPC common endpoint for authentication (official API method)
      // Reference: https://www.odoo.com/documentation/17.0/developer/reference/external_api.html
      const response = await axios.post(
        `${baseUrl}/xmlrpc/2/common`,
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            service: 'common',
            method: 'authenticate',
            args: [
              this.config.database,
              this.config.username,
              this.config.apiKey,
              {}
            ]
          }
        },
        {
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );

      console.log(`📥 Odoo response status: ${response.status}`);
      console.log(`📥 Odoo response data:`, JSON.stringify(response.data));

      if (response.data.error) {
        const errorMsg = response.data.error.data?.message || response.data.error.message || 'Unknown error';
        throw new Error(`Odoo authentication failed: ${errorMsg}`);
      }

      const uid = response.data.result;
      
      if (!uid || typeof uid !== 'number') {
        throw new Error(`Odoo authentication failed: Invalid UID returned (${uid})`);
      }

      console.log(`✓ Odoo authenticated successfully: UID ${uid}, Database: ${this.config.database}, User: ${this.config.username}`);

      return { 
        uid: uid,
        session_id: ''
      };
    } catch (error: any) {
      console.error('❌ Odoo authentication error:', error.message);
      if (error.response?.data) {
        console.error('❌ Odoo error response:', JSON.stringify(error.response.data));
      }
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
      const { uid } = await this.authenticate();
      
      const normalizedDomain = this.normalizeDomain(domain);
      
      if (!normalizedDomain) {
        return {
          domain,
          existsInOdoo: false
        };
      }

      // Normalize URL (ensure no trailing slash)
      const baseUrl = this.config.url.replace(/\/$/, '');

      // Search for companies (is_company = True) with matching website using XML-RPC object endpoint
      const response = await axios.post(
        `${baseUrl}/xmlrpc/2/object`,
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            service: 'object',
            method: 'execute_kw',
            args: [
              this.config.database,
              uid,
              this.config.apiKey,
              'res.partner',
              'search_read',
              [[
                ['is_company', '=', true],
                ['website', '!=', false]
              ]],
              {
                fields: ['id', 'name', 'website'],
                limit: 1000
              }
            ]
          }
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.error) {
        console.error('Odoo search error:', JSON.stringify(response.data.error));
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
          const matches = partnerDomain === normalizedDomain;
          if (matches) {
            console.log(`✓ Found match in Odoo: ${domain} matches partner #${partner.id} "${partner.name}" (${partner.website})`);
          }
          return matches;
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

      console.log(`ℹ No match found in Odoo for: ${domain} (normalized: ${normalizedDomain})`);
      return {
        domain,
        existsInOdoo: false
      };
    } catch (error: any) {
      console.error(`Error checking domain ${domain} in Odoo:`, error.message);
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
