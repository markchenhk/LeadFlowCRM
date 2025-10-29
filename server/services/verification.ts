import dns from "dns";
import { promisify } from "util";

const resolveMx = promisify(dns.resolveMx);
const resolve = promisify(dns.resolve);

export interface VerificationResult {
  isValid: boolean;
  confidence: number;
  checks: {
    domainExists: boolean;
    hasEmail: boolean;
    nameMatches: boolean;
    businessStatus: "active" | "inactive" | "unknown";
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

    // Verify company name matches domain
    const nameMatch = await this.verifyCompanyDomainMatch(params.companyName, params.domain);
    if (!nameMatch.matches) {
      warnings.push("Company name does not match domain");
    }

    // Calculate overall confidence score
    let confidence = 0;
    
    if (domainExists) confidence += 30;
    if (hasEmail) confidence += 20;
    if (nameMatch.matches) confidence += nameMatch.confidence * 0.5;

    // Business status check (simplified - can be enhanced with external APIs)
    const businessStatus = (domainExists && hasEmail) ? "active" : "unknown";

    const isValid = confidence >= 60 && domainExists;

    return {
      isValid,
      confidence: Math.min(100, Math.round(confidence)),
      checks: {
        domainExists,
        hasEmail,
        nameMatches: nameMatch.matches,
        businessStatus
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
