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

        // Build search patterns to match various formats Odoo might store
        const searchPatterns = [
          normalizedDomain,
          `www.${normalizedDomain}`,
          `http://${normalizedDomain}`,
          `https://${normalizedDomain}`,
          `http://www.${normalizedDomain}`,
          `https://www.${normalizedDomain}`
        ];

        // Use ilike (case-insensitive LIKE) to search for any of these patterns
        const searchDomain = [
          ['is_company', '=', true],
          '|', '|', '|', '|', '|',
          ['website', 'ilike', normalizedDomain],
          ['website', 'ilike', `www.${normalizedDomain}`],
          ['website', 'ilike', `http://${normalizedDomain}`],
          ['website', 'ilike', `https://${normalizedDomain}`],
          ['website', 'ilike', `http://www.${normalizedDomain}`],
          ['website', 'ilike', `https://www.${normalizedDomain}`]
        ];

        client.methodCall(
          'execute_kw',
          [
            this.config.database,
            uid,
            this.config.apiKey,
            'res.partner',
            'search_read',
            [searchDomain],
            {
              fields: ['id', 'name', 'website'],
              limit: 100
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
              // Find the best matching partner by normalizing their website
              const matchingPartner = partners.find((partner: any) => {
                if (!partner.website) return false;
                const partnerDomain = this.normalizeDomain(partner.website);
                return partnerDomain === normalizedDomain;
              });
              
              if (matchingPartner) {
                console.log(`✓ Found match in Odoo: ${domain} matches partner #${matchingPartner.id} "${matchingPartner.name}" (${matchingPartner.website})`);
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

  async createPartner(companyData: { name: string; website: string; email?: string }): Promise<{ success: boolean; partnerId?: number; error?: string }> {
    try {
      const { uid } = await this.authenticate();
      
      return new Promise((resolve) => {
        try {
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

          const partnerData: any = {
            name: companyData.name,
            is_company: true,
            website: companyData.website,
          };

          if (companyData.email) {
            partnerData.email = companyData.email;
          }

          client.methodCall(
            'execute_kw',
            [
              this.config.database,
              uid,
              this.config.apiKey,
              'res.partner',
              'create',
              [partnerData]
            ],
            (error, partnerId) => {
              if (error) {
                console.error(`Error creating partner ${companyData.name} in Odoo:`, error.message);
                resolve({
                  success: false,
                  error: error.message
                });
                return;
              }

              console.log(`✓ Created partner in Odoo: ${companyData.name} (ID: ${partnerId})`);
              resolve({
                success: true,
                partnerId: partnerId as number
              });
            }
          );
        } catch (error: any) {
          console.error(`Error creating partner ${companyData.name} in Odoo:`, error.message);
          resolve({
            success: false,
            error: error.message
          });
        }
      });
    } catch (error: any) {
      console.error(`Error authenticating for partner creation:`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async batchCreatePartners(companies: Array<{ name: string; website: string; email?: string }>): Promise<{ created: number; failed: number; results: Array<{ name: string; success: boolean; partnerId?: number; error?: string }> }> {
    const results: Array<{ name: string; success: boolean; partnerId?: number; error?: string }> = [];
    let created = 0;
    let failed = 0;

    for (const company of companies) {
      const result = await this.createPartner(company);
      results.push({
        name: company.name,
        ...result
      });

      if (result.success) {
        created++;
      } else {
        failed++;
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return { created, failed, results };
  }

  async createContactPartner(contactData: { name: string; email: string; parentId?: number; title?: string; phone?: string }): Promise<{ success: boolean; partnerId?: number; error?: string }> {
    try {
      const { uid } = await this.authenticate();
      
      return new Promise((resolve) => {
        try {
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

          const partnerData: any = {
            name: contactData.name,
            is_company: false,
            email: contactData.email,
          };

          if (contactData.parentId) {
            partnerData.parent_id = contactData.parentId;
          }

          if (contactData.title) {
            partnerData.function = contactData.title;
          }

          if (contactData.phone) {
            partnerData.phone = contactData.phone;
          }

          client.methodCall(
            'execute_kw',
            [
              this.config.database,
              uid,
              this.config.apiKey,
              'res.partner',
              'create',
              [partnerData]
            ],
            (error, partnerId) => {
              if (error) {
                console.error(`Error creating contact ${contactData.name} in Odoo:`, error.message);
                resolve({
                  success: false,
                  error: error.message
                });
                return;
              }

              console.log(`✓ Created contact in Odoo: ${contactData.name} (ID: ${partnerId})`);
              resolve({
                success: true,
                partnerId: partnerId as number
              });
            }
          );
        } catch (error: any) {
          console.error(`Error in createContactPartner for ${contactData.name}:`, error.message);
          resolve({
            success: false,
            error: error.message
          });
        }
      });
    } catch (error: any) {
      console.error(`Auth error in createContactPartner:`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async batchCreateContactPartners(contacts: Array<{ name: string; email: string; parentId?: number; title?: string; phone?: string }>): Promise<{ created: number; failed: number; results: Array<{ name: string; success: boolean; partnerId?: number; error?: string }> }> {
    const results: Array<{ name: string; success: boolean; partnerId?: number; error?: string }> = [];
    let created = 0;
    let failed = 0;

    for (const contact of contacts) {
      const result = await this.createContactPartner(contact);
      results.push({
        name: contact.name,
        ...result
      });

      if (result.success) {
        created++;
      } else {
        failed++;
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return { created, failed, results };
  }
}
