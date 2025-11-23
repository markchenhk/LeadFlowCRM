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
      
      console.log(`🔐 Attempting Odoo authentication...`);
      console.log(`   URL: ${baseUrl}`);
      console.log(`   Database: ${this.config.database}`);
      console.log(`   Username: ${this.config.username}`);
      console.log(`   Password length: ${this.config.apiKey?.length || 0} chars`);
      
      // Use JSON-RPC web session authenticate endpoint
      const response = await axios.post(
        `${baseUrl}/web/session/authenticate`,
        {
          jsonrpc: '2.0',
          params: {
            db: this.config.database,
            login: this.config.username,
            password: this.config.apiKey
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

      const result = response.data.result;
      
      if (!result || !result.uid) {
        throw new Error('Odoo authentication failed: No UID in response');
      }

      // Extract session_id from cookies
      const cookies = response.headers['set-cookie'] || [];
      let sessionId = '';
      for (const cookie of cookies) {
        if (cookie.startsWith('session_id=')) {
          sessionId = cookie.split(';')[0].split('=')[1];
          break;
        }
      }

      console.log(`✓ Odoo authenticated successfully: UID ${result.uid}, Database: ${this.config.database}, User: ${this.config.username}`);

      return { 
        uid: result.uid,
        session_id: sessionId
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
      const { uid, session_id } = await this.authenticate();
      
      const normalizedDomain = this.normalizeDomain(domain);
      
      if (!normalizedDomain) {
        return {
          domain,
          existsInOdoo: false
        };
      }

      // Search for companies (is_company = True) with matching website using JSON-RPC
      const response = await axios.post(
        `${this.config.url}/web/dataset/call_kw`,
        {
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
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Cookie': session_id ? `session_id=${session_id}` : ''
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
