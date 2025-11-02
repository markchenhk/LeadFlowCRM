import { ApiServiceSettings } from "@shared/schema";

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OpenRouterChatRequest {
  model: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  max_tokens?: number;
  response_format?: { type: "json_object" };
}

export interface OpenRouterChatResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class OpenRouterService {
  private apiKey: string;
  private baseUrl: string;
  private model: string;

  constructor(apiKey: string, model: string = "openai/gpt-4o-mini", baseUrl: string = "https://openrouter.ai/api/v1") {
    this.apiKey = apiKey;
    this.model = model;
    this.baseUrl = baseUrl;
  }

  async chat(messages: OpenRouterMessage[], options?: {
    temperature?: number;
    max_tokens?: number;
    jsonMode?: boolean;
  }): Promise<string> {
    try {
      const request: OpenRouterChatRequest = {
        model: this.model,
        messages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.max_tokens ?? 2000,
      };

      if (options?.jsonMode) {
        request.response_format = { type: "json_object" };
      }

      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.apiKey}`,
          "HTTP-Referer": process.env.PROD_DOMAIN || process.env.DEV_DOMAIN || "http://localhost:5000",
          "X-Title": "EasyLeadFlow CRM"
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
      }

      const data: OpenRouterChatResponse = await response.json();
      
      if (!data.choices || data.choices.length === 0) {
        throw new Error("No response from OpenRouter");
      }

      return data.choices[0].message.content;
    } catch (error) {
      console.error("OpenRouter chat error:", error);
      throw error;
    }
  }

  async validateApiKey(): Promise<boolean> {
    try {
      await this.chat([
        { role: "user", content: "Hello" }
      ], { max_tokens: 10 });
      return true;
    } catch (error) {
      console.error("OpenRouter API key validation failed:", error);
      return false;
    }
  }

  async analyzeCompany(companyData: {
    name: string;
    domain: string;
    description?: string;
    industry?: string;
    website?: string;
  }, attributes: string[]): Promise<any> {
    const systemPrompt = `You are a business intelligence analyst. Analyze companies and extract specific attributes accurately. Always respond with valid JSON.`;

    const userPrompt = `Analyze this company and extract the following attributes: ${attributes.join(", ")}.

Company Information:
- Name: ${companyData.name}
- Domain: ${companyData.domain}
${companyData.description ? `- Description: ${companyData.description}` : ""}
${companyData.industry ? `- Industry: ${companyData.industry}` : ""}
${companyData.website ? `- Website: ${companyData.website}` : ""}

For each attribute, provide:
1. The extracted value
2. A confidence score (0-100)

Return JSON in this format:
{
  "attributes": {
    "industry": { "value": "FinTech", "confidence": 95 },
    "companySize": { "value": "100-500", "confidence": 80 },
    ...
  }
}`;

    const responseText = await this.chat([
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ], {
      jsonMode: true,
      temperature: 0.3
    });

    return JSON.parse(responseText);
  }

  async generateLeadRecommendations(params: {
    customPrompt?: string;
    existingCompanies?: Array<{
      name: string;
      domain: string;
      industry?: string;
      size?: string;
      location?: string;
    }>;
    attributes: Record<string, { weight: number; enabled: boolean }>;
    customAttributes?: Array<{ name: string; prompt: string }>;
    keywords?: Array<{ keyword: string; weight: number; enabled: boolean }>;
    targetLocations?: string[];
    count?: number;
  }): Promise<any> {
    const { customPrompt, existingCompanies, attributes, customAttributes, keywords, targetLocations, count = 20 } = params;

    const enabledAttrs = Object.entries(attributes)
      .filter(([_, config]) => config.enabled)
      .map(([name, config]) => `${name} (weight: ${config.weight}%)`)
      .join(", ");

    const enabledKeywords = keywords && keywords.length > 0
      ? keywords
          .filter(k => k.enabled)
          .map(k => `${k.keyword} (weight: ${k.weight}%)`)
          .join(", ")
      : "";

    console.log('🤖 OpenRouter Lead Generation Request:', {
      customPrompt: customPrompt ? `"${customPrompt.substring(0, 100)}..."` : 'none',
      companiesCount: existingCompanies?.length || 0,
      enabledAttributes: enabledAttrs,
      enabledKeywords: enabledKeywords || 'none',
      customAttributesCount: customAttributes?.length || 0,
      targetLocations: targetLocations?.join(', ') || 'any',
      requestedCount: count
    });

    const systemPrompt = `You are a B2B lead generation expert. Based on user requirements, recommend companies that would be valuable leads. Always respond with valid JSON.`;

    let userPrompt = customPrompt 
      ? `${customPrompt}

${enabledAttrs ? `Additional matching criteria (with importance weights):
${enabledAttrs}` : ""}`
      : `I have these companies in my CRM:
${existingCompanies?.map(c => `- ${c.name} (${c.domain}): ${c.industry || "Unknown industry"}, ${c.size || "Unknown size"}, ${c.location || "Unknown location"}`).join("\n") || "No companies provided"}

My matching criteria (with importance weights):
${enabledAttrs}`;

    userPrompt += `
${customAttributes && customAttributes.length > 0 ? `
Additional custom criteria:
${customAttributes.map(attr => `- ${attr.name}: ${attr.prompt}`).join("\n")}
` : ""}

${enabledKeywords ? `
Keywords to match (companies must be related to these):
${enabledKeywords}
` : ""}

${targetLocations && targetLocations.length > 0 ? `
CRITICAL GEOGRAPHIC REQUIREMENT:
Target Geography: ${targetLocations.join(', ')}
ONLY recommend companies that are LOCATED IN or HEADQUARTERED IN these specific regions: ${targetLocations.join(', ')}.
Do NOT recommend companies from other locations, even if they serve these markets.
The company's physical headquarters or main office MUST be in one of these locations: ${targetLocations.join(', ')}.
This is a MANDATORY requirement - geographic matching is the highest priority.
` : ""}

Recommend ${count} similar companies that would be good leads for me. For each company, provide:
- name: Company name
- domain: Company website domain (verify it's correct and not a parking page)
- industry: Primary industry
- companySize: Estimated employee count range
- location: Headquarters location${targetLocations && targetLocations.length > 0 ? ` (MUST be one of: ${targetLocations.join(', ')})` : ''}
- matchScore: How well it matches (0-100)
- matchingAttributes: List of which attributes matched (use "keyword: <keyword>" format for keyword matches)
- reason: Brief explanation why it's a good match

IMPORTANT: 
- Only recommend real, currently active companies. Verify domains are correct.
- DO NOT recommend parked domains, domains for sale, or placeholder websites.
${targetLocations && targetLocations.length > 0 ? `- GEOGRAPHIC REQUIREMENT: Every company's location field MUST match one of: ${targetLocations.join(', ')}. This is MANDATORY.` : ''}
- When keywords match, include them in matchingAttributes as "keyword: <keyword_name>"
- Standard attributes should be listed by their attribute name

Return JSON in this format:
{
  "recommendations": [
    {
      "name": "Company Name",
      "domain": "company.com",
      "industry": "Industry",
      "companySize": "100-500",
      "location": "City, Country",
      "matchScore": 85,
      "matchingAttributes": ["industry", "companySize", "keyword: SaaS"],
      "reason": "Brief explanation"
    },
    ...
  ]
}`;

    const responseText = await this.chat([
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ], {
      jsonMode: true,
      temperature: 0.5,  // Lower temperature for more deterministic/accurate location matching
      max_tokens: 4000
    });

    return JSON.parse(responseText);
  }
}

export function createOpenRouterService(settings: ApiServiceSettings): OpenRouterService | null {
  if (!settings.apiKey) {
    return null;
  }

  const model = (settings.settings as any)?.model || "openai/gpt-4o-mini";
  return new OpenRouterService(settings.apiKey, model, settings.baseUrl);
}
