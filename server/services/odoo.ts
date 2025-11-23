import xmlrpc from 'xmlrpc';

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
    return new Promise((resolve, reject) => {
      try {
        const baseUrl = this.config.url.replace(/\/$/, '');
        const urlObj = new URL(baseUrl);
        
        console.log(`🔐 Attempting Odoo authentication via XML-RPC...`);
        console.log(`   URL: ${baseUrl}`);
        console.log(`   Database: ${this.config.database}`);
        console.log(`   Username: ${this.config.username}`);
        console.log(`   Password length: ${this.config.apiKey?.length || 0} chars`);

        const secure = urlObj.protocol === 'https:';
        const client = secure
          ? xmlrpc.createSecureClient({
              host: urlObj.hostname,
              port: urlObj.port ? parseInt(urlObj.port) : 443,
              path: '/xmlrpc/2/common'
            })
          : xmlrpc.createClient({
              host: urlObj.hostname,
              port: urlObj.port ? parseInt(urlObj.port) : 80,
              path: '/xmlrpc/2/common'
            });

        client.methodCall(
          'authenticate',
          [this.config.database, this.config.username, this.config.apiKey, {}],
          (error, uid) => {
            if (error) {
              console.error('❌ Odoo authentication error:', error.message);
              reject(new Error(`Odoo authentication failed: ${error.message}`));
              return;
            }

            if (!uid || typeof uid !== 'number') {
              console.error('❌ Invalid UID returned:', uid);
              reject(new Error(`Odoo authentication failed: Invalid UID returned (${uid})`));
              return;
            }

            console.log(`✓ Odoo authenticated successfully: UID ${uid}, Database: ${this.config.database}, User: ${this.config.username}`);
            resolve({ uid, session_id: '' });
          }
        );
      } catch (error: any) {
        console.error('❌ Odoo authentication setup error:', error.message);
        reject(error);
      }
    });
  }

  private normalizeDomain(url: string): string {
    if (!url) return '';
    
    let normalized = url.toLowerCase().trim();
    
    normalized = normalized.replace(/^https?:\/\//, '');
    normalized = normalized.replace(/^www\./, '');
    normalized = normalized.replace(/\/$/, '');
    normalized = normalized.split('/')[0];
    normalized = normalized.split('?')[0];
    
    return normalized;
  }

  private async checkDomainExistsWithUid(domain: string, uid: number): Promise<OdooPartnerCheck> {
    return new Promise((resolve) => {
      try {
        const normalizedDomain = this.normalizeDomain(domain);
        
        if (!normalizedDomain) {
          resolve({
            domain,
            existsInOdoo: false
          });
          return;
        }

        const baseUrl = this.config.url.replace(/\/$/, '');
        const urlObj = new URL(baseUrl);
        const secure = urlObj.protocol === 'https:';
        
        const client = secure
          ? xmlrpc.createSecureClient({
              host: urlObj.hostname,
              port: urlObj.port ? parseInt(urlObj.port) : 443,
              path: '/xmlrpc/2/object'
            })
          : xmlrpc.createClient({
              host: urlObj.hostname,
              port: urlObj.port ? parseInt(urlObj.port) : 80,
              path: '/xmlrpc/2/object'
            });

        client.methodCall(
          'execute_kw',
          [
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
          ],
          (error, partners) => {
            if (error) {
              console.error(`Error checking domain ${domain} in Odoo:`, error.message);
              resolve({
                domain,
                existsInOdoo: false
              });
              return;
            }

            if (partners && partners.length > 0) {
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
                resolve({
                  domain,
                  existsInOdoo: true,
                  partnerId: matchingPartner.id,
                  partnerName: matchingPartner.name
                });
                return;
              }
            }

            console.log(`ℹ No match found in Odoo for: ${domain} (normalized: ${normalizedDomain})`);
            resolve({
              domain,
              existsInOdoo: false
            });
          }
        );
      } catch (error: any) {
        console.error(`Error checking domain ${domain} in Odoo:`, error.message);
        resolve({
          domain,
          existsInOdoo: false
        });
      }
    });
  }

  async checkDomainExists(domain: string): Promise<OdooPartnerCheck> {
    try {
      const { uid } = await this.authenticate();
      return await this.checkDomainExistsWithUid(domain, uid);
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
    
    try {
      const { uid } = await this.authenticate();
      
      const batchSize = 5;
      for (let i = 0; i < domains.length; i += batchSize) {
        const batch = domains.slice(i, i + batchSize);
        const batchPromises = batch.map(domain => this.checkDomainExistsWithUid(domain, uid));
        
        const batchResults = await Promise.all(batchPromises);
        batchResults.forEach(result => {
          results.set(result.domain, result);
        });
        
        if (i + batchSize < domains.length) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }
    } catch (error: any) {
      console.error('Error in batch domain check:', error.message);
    }
    
    return results;
  }

  async checkDomainsExist(domains: string[]): Promise<Record<string, { exists: boolean; message: string }>> {
    const checkResults = await this.batchCheckDomains(domains);
    const results: Record<string, { exists: boolean; message: string }> = {};
    
    for (const [domain, check] of checkResults.entries()) {
      results[domain] = {
        exists: check.existsInOdoo,
        message: check.existsInOdoo ? 'Company exists in Odoo' : 'New company'
      };
    }
    
    return results;
  }
}
