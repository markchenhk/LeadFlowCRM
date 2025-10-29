import dns from "dns";
import { promisify } from "util";
import https from "https";
import http from "http";

const resolveMx = promisify(dns.resolveMx);
const resolve = promisify(dns.resolve);

export interface VerificationResult {
  isValid: boolean;
  confidence: number;
  checks: {
    domainExists: boolean;
    hasEmail: boolean;
    nameMatches: boolean;
    websiteAccessible: boolean;
    httpsEnabled: boolean;
    businessStatus: "active" | "inactive" | "unknown";
    isParkedDomain: boolean;
  };
  warnings: string[];
}

export class VerificationService {
  async verifyDomain(domain: string): Promise<boolean> {
    try {
      // Check if domain has valid DNS records
      await resolve(domain);
      return true;
    } catch (error) {
      return false;
    }
  }

  async verifyEmailCapability(domain: string): Promise<boolean> {
    try {
      // Check if domain has MX records (email servers)
      const mxRecords = await resolveMx(domain);
      return mxRecords && mxRecords.length > 0;
    } catch (error) {
      return false;
    }
  }

  async verifyHttpsWebsite(domain: string): Promise<{ accessible: boolean; httpsEnabled: boolean; content?: string }> {
    const checkUrl = (url: string, useHttps: boolean): Promise<{ success: boolean; content?: string }> => {
      return new Promise((resolve) => {
        const client = useHttps ? https : http;
        const request = client.get(url, { timeout: 5000 }, (res) => {
          // Consider 2xx, 3xx as successful
          const success = res.statusCode !== undefined && res.statusCode < 400;
          
          if (success) {
            let data = '';
            res.on('data', (chunk) => {
              data += chunk;
              // Limit content collection to first 50KB
              if (data.length > 50000) {
                res.destroy();
              }
            });
            res.on('end', () => {
              resolve({ success: true, content: data });
            });
          } else {
            resolve({ success: false });
            request.destroy();
          }
        });
        
        request.on('error', () => {
          resolve({ success: false });
        });
        
        request.on('timeout', () => {
          request.destroy();
          resolve({ success: false });
        });
      });
    };

    try {
      // Try HTTPS first
      const httpsResult = await checkUrl(`https://${domain}`, true);
      if (httpsResult.success) {
        return { accessible: true, httpsEnabled: true, content: httpsResult.content };
      }

      // Fallback to HTTP
      const httpResult = await checkUrl(`http://${domain}`, false);
      if (httpResult.success) {
        return { accessible: true, httpsEnabled: false, content: httpResult.content };
      }

      return { accessible: false, httpsEnabled: false };
    } catch (error) {
      return { accessible: false, httpsEnabled: false };
    }
  }

  async checkDomainParking(domain: string, htmlContent?: string): Promise<boolean> {
    // High-confidence parking indicators (one match = parked)
    const strongParkingIndicators = [
      'godaddy.com/dpp.aspx',
      'godaddy.com/forsale',
      'parkingcrew.net',
      'sedo.com',
      'sedoparking',
      'bodis.com',
      'parklogic.com',
      'domainactive.com',
      'afternic.com',
      'hugedomains.com',
      'dan.com/buy-domain',
      'this domain is for sale',
      'buy this domain',
      'domain parking',
      'parked free, courtesy of',
      'cashparking',
      'domain portfolio'
    ];
    
    // Common parking service indicators (need 2+ matches)
    const weakParkingIndicators = [
      'godaddy',
      'namecheap',
      'domain.com',
      'domain for sale',
      'expired domain',
      'domain available',
      'register this domain',
      'renew your domain',
      'this page is parked',
      'coming soon',
      'under construction',
      'website coming soon',
      'domain has been registered',
      'great domain'
    ];

    if (!htmlContent) {
      return false;
    }

    const lowerContent = htmlContent.toLowerCase();
    
    // Check for strong indicators first (single match = parked)
    const hasStrongIndicator = strongParkingIndicators.some(indicator => 
      lowerContent.includes(indicator)
    );
    
    if (hasStrongIndicator) {
      console.log(`🚫 Parking detected (strong indicator) for ${domain}`);
      return true;
    }
    
    // Check for multiple weak indicators (need at least 2)
    const weakMatchCount = weakParkingIndicators.filter(indicator => 
      lowerContent.includes(indicator)
    ).length;

    if (weakMatchCount >= 2) {
      console.log(`🚫 Parking detected (${weakMatchCount} weak indicators) for ${domain}`);
      return true;
    }
    
    // Additional heuristic: very short content + "domain" keyword often = parking
    if (htmlContent.length < 5000 && lowerContent.includes('domain') && lowerContent.includes('available')) {
      console.log(`🚫 Parking detected (short content heuristic) for ${domain}`);
      return true;
    }

    return false;
  }

  async verifyCompanyDomainMatch(companyName: string, domain: string): Promise<{
    matches: boolean;
    confidence: number;
  }> {
    // Normalize company name and domain for comparison
    const normalizedCompanyName = companyName.toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    
    const normalizedDomain = domain.toLowerCase()
      .replace(/\.(com|net|org|io|co|ai|app)$/, "") // Remove common TLDs
      .replace(/[^a-z0-9]/g, "");

    // Direct match
    if (normalizedDomain === normalizedCompanyName) {
      return { matches: true, confidence: 100 };
    }

    // Substring match
    if (normalizedDomain.includes(normalizedCompanyName) || normalizedCompanyName.includes(normalizedDomain)) {
      const longerLength = Math.max(normalizedDomain.length, normalizedCompanyName.length);
      const shorterLength = Math.min(normalizedDomain.length, normalizedCompanyName.length);
      const confidence = Math.round((shorterLength / longerLength) * 90);
      return { matches: true, confidence };
    }

    // Calculate similarity score
    const similarity = this.calculateSimilarity(normalizedCompanyName, normalizedDomain);
    
    if (similarity > 0.7) {
      return { matches: true, confidence: Math.round(similarity * 80) };
    }

    return { matches: false, confidence: Math.round(similarity * 50) };
  }

  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  async verifyLeadRecommendation(params: {
    companyName: string;
    domain: string;
  }): Promise<VerificationResult> {
    const warnings: string[] = [];
    
    // Check if domain exists and is reachable
    const domainExists = await this.verifyDomain(params.domain);
    if (!domainExists) {
      warnings.push("Domain does not have valid DNS records");
    }

    // Check if domain has email capability
    const hasEmail = await this.verifyEmailCapability(params.domain);
    if (!hasEmail) {
      warnings.push("Domain does not have email servers configured");
    }

    // Check if website is accessible via HTTPS
    const websiteCheck = await this.verifyHttpsWebsite(params.domain);
    if (!websiteCheck.accessible) {
      warnings.push("Website is not accessible");
    } else if (!websiteCheck.httpsEnabled) {
      warnings.push("Website does not support HTTPS");
    }

    // Check for domain parking
    const isParkedDomain = await this.checkDomainParking(params.domain, websiteCheck.content);
    if (isParkedDomain) {
      warnings.push("Domain appears to be parked or for sale");
      console.log(`⚠️  ${params.domain} is a parked domain`);
    } else if (websiteCheck.content) {
      console.log(`✅ ${params.domain} passed parking check`);
    }

    // Verify company name matches domain
    const nameMatch = await this.verifyCompanyDomainMatch(params.companyName, params.domain);
    if (!nameMatch.matches) {
      warnings.push("Company name does not match domain");
    }

    // Calculate overall confidence score
    let confidence = 0;
    
    if (domainExists) confidence += 20;
    if (hasEmail) confidence += 15;
    if (websiteCheck.accessible) confidence += 25;
    if (websiteCheck.httpsEnabled) confidence += 10;
    if (nameMatch.matches) confidence += nameMatch.confidence * 0.3;
    
    // Heavily penalize parked domains
    if (isParkedDomain) {
      confidence = Math.max(0, confidence - 50);
    }

    // Business status check (enhanced)
    let businessStatus: "active" | "inactive" | "unknown" = "unknown";
    if (domainExists && websiteCheck.accessible && hasEmail && !isParkedDomain) {
      businessStatus = "active";
    } else if (!domainExists || !websiteCheck.accessible || isParkedDomain) {
      businessStatus = "inactive";
    }

    const isValid = confidence >= 60 && domainExists && websiteCheck.accessible && !isParkedDomain;

    return {
      isValid,
      confidence: Math.min(100, Math.round(confidence)),
      checks: {
        domainExists,
        hasEmail,
        nameMatches: nameMatch.matches,
        websiteAccessible: websiteCheck.accessible,
        httpsEnabled: websiteCheck.httpsEnabled,
        businessStatus,
        isParkedDomain
      },
      warnings
    };
  }

  async batchVerifyRecommendations(recommendations: Array<{
    companyName: string;
    domain: string;
  }>): Promise<Map<string, VerificationResult>> {
    const results = new Map<string, VerificationResult>();
    
    // Process in batches to avoid overwhelming DNS servers
    const batchSize = 5;
    for (let i = 0; i < recommendations.length; i += batchSize) {
      const batch = recommendations.slice(i, i + batchSize);
      const batchPromises = batch.map(async (rec) => {
        const result = await this.verifyLeadRecommendation(rec);
        return { domain: rec.domain, result };
      });
      
      const batchResults = await Promise.all(batchPromises);
      batchResults.forEach(({ domain, result }) => {
        results.set(domain, result);
      });
      
      // Small delay between batches
      if (i + batchSize < recommendations.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    return results;
  }
}

export const verificationService = new VerificationService();
