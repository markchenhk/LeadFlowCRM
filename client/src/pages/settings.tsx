import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle, Settings as SettingsIcon, ExternalLink, Key, Shield, Search, Mail, Sparkles, Building2, Database } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { ApiServiceSettings } from "@shared/schema";

interface ServiceInfo {
  name: string;
  description: string;
  website: string;
  features: string[];
}

interface ServiceCategory {
  title: string;
  description: string;
  icon: string;
}

const serviceCategories: Record<string, ServiceCategory> = {
  discovery: {
    title: "Contact Discovery APIs",
    description: "Services for finding and enriching contact information from company data",
    icon: "search"
  },
  email: {
    title: "Email Finder & Verification APIs", 
    description: "Services for finding and verifying email addresses of discovered contacts",
    icon: "mail"
  },
  linkedin: {
    title: "LinkedIn Data Services",
    description: "Services for discovering and enriching company data from LinkedIn",
    icon: "building"
  },
  ai: {
    title: "AI & LLM Services",
    description: "Large Language Model services for AI-powered lead recommendations and analysis",
    icon: "sparkles"
  },
  integration: {
    title: "CRM & Database Integrations",
    description: "Connect with your existing CRM and database systems to avoid duplicates",
    icon: "database"
  }
};

const serviceDefaults: Record<string, { baseUrl: string; info: ServiceInfo; category: string }> = {
  pubrio: {
    baseUrl: "https://api.pubrio.com",
    category: "discovery",
    info: {
      name: "Pubrio",
      description: "Find verified contact information and organizational data from company domains",
      website: "https://pubrio.com",
      features: [
        "Company contact discovery",
        "Organizational structure mapping", 
        "Contact enrichment",
        "Bulk domain processing"
      ]
    }
  },
  hunter: {
    baseUrl: "https://api.hunter.io/v2",
    category: "email",
    info: {
      name: "Hunter.io", 
      description: "Professional email finder and verifier for businesses",
      website: "https://hunter.io",
      features: [
        "Individual email finding",
        "Email verification & validation",
        "Confidence scoring",
        "Deliverability checking"
      ]
    }
  },
  anymailfinder: {
    baseUrl: "https://api.anymailfinder.com/v5.0",
    category: "email",
    info: {
      name: "AnyMailFinder",
      description: "Find all emails from company domains with high accuracy",
      website: "https://anymailfinder.com",
      features: [
        "Company domain email discovery",
        "Individual email finding", 
        "Email verification",
        "Bulk email search"
      ]
    }
  },
  apollo: {
    baseUrl: "https://api.apollo.io/v1",
    category: "discovery", 
    info: {
      name: "Apollo.io",
      description: "B2B contact database for finding verified business emails",
      website: "https://apollo.io",
      features: [
        "People search by company domain",
        "Contact enrichment",
        "Email verification",
        "Job title and department filters"
      ]
    }
  },
  harvest: {
    baseUrl: "https://api.harvest-api.com/v1",
    category: "linkedin",
    info: {
      name: "Harvest API",
      description: "Discover and enrich company data from LinkedIn with powerful search capabilities",
      website: "https://harvest-api.com",
      features: [
        "LinkedIn company search",
        "Company profile enrichment",
        "Employee data discovery",
        "Advanced filtering options"
      ]
    }
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    category: "ai",
    info: {
      name: "OpenRouter",
      description: "Access multiple AI models (GPT-4, Claude, Gemini) through one unified API for lead analysis and recommendations",
      website: "https://openrouter.ai",
      features: [
        "AI-powered company analysis",
        "Intelligent lead recommendations",
        "Custom attribute extraction",
        "Multiple LLM model support (GPT-4, Claude, Gemini, etc.)"
      ]
    }
  },
  odoo: {
    baseUrl: "",
    category: "integration",
    info: {
      name: "Odoo",
      description: "Connect to your Odoo CRM to check for duplicate companies and verify leads against existing partners",
      website: "https://www.odoo.com",
      features: [
        "Duplicate company detection",
        "Partner database verification",
        "Company website matching",
        "Real-time lead verification"
      ]
    }
  },
  salesforce: {
    baseUrl: "",
    category: "integration",
    info: {
      name: "Salesforce",
      description: "Connect to Salesforce CRM to sync leads, check for duplicates, and manage your sales pipeline",
      website: "https://www.salesforce.com",
      features: [
        "Lead and account sync",
        "Duplicate detection",
        "Opportunity management",
        "Contact enrichment"
      ]
    }
  },
  hubspot: {
    baseUrl: "",
    category: "integration",
    info: {
      name: "HubSpot",
      description: "Connect to HubSpot CRM to manage contacts, companies, and deals with seamless synchronization",
      website: "https://www.hubspot.com",
      features: [
        "Contact and company sync",
        "Deal pipeline integration",
        "Duplicate detection",
        "Activity tracking"
      ]
    }
  }
};

// Popular OpenRouter models
const OPENROUTER_MODELS = [
  { id: "openai/gpt-4o", name: "GPT-4o (Fast, Latest)" },
  { id: "openai/gpt-4o-mini", name: "GPT-4o Mini (Cost-effective)" },
  { id: "openai/gpt-4-turbo", name: "GPT-4 Turbo" },
  { id: "anthropic/claude-3.5-sonnet", name: "Claude 3.5 Sonnet" },
  { id: "anthropic/claude-3-opus", name: "Claude 3 Opus (Most capable)" },
  { id: "anthropic/claude-3-haiku", name: "Claude 3 Haiku (Fast)" },
  { id: "google/gemini-pro-1.5", name: "Gemini Pro 1.5" },
  { id: "google/gemini-flash-1.5", name: "Gemini Flash 1.5 (Fast)" },
  { id: "meta-llama/llama-3.1-70b-instruct", name: "Llama 3.1 70B" },
  { id: "mistralai/mistral-large", name: "Mistral Large" },
  { id: "custom", name: "Custom Model..." }
];

function ServiceCard({ 
  serviceKey,
  service, 
  setting, 
  onSave, 
  onDelete, 
  isSaving 
}: { 
  serviceKey: string;
  service: ServiceInfo;
  setting?: ApiServiceSettings;
  onSave: (data: Partial<ApiServiceSettings>) => void;
  onDelete?: () => void;
  isSaving: boolean;
}) {
  const [apiKey, setApiKey] = useState(setting?.apiKey || "");
  const [isEnabled, setIsEnabled] = useState(setting?.isEnabled || false);
  const [isEditing, setIsEditing] = useState(!setting);
  const [odooStatus, setOdooStatus] = useState<any>(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  
  // Service-specific state
  const isOpenRouter = service.name === "OpenRouter";
  const isOdoo = service.name === "Odoo";
  const isSalesforce = service.name === "Salesforce";
  const isHubSpot = service.name === "HubSpot";
  const isCrmIntegration = isOdoo || isSalesforce || isHubSpot;
  
  const [selectedModel, setSelectedModel] = useState(
    (setting?.settings as any)?.model || "openai/gpt-4o-mini"
  );
  const [customModel, setCustomModel] = useState("");
  const [showCustomModel, setShowCustomModel] = useState(
    selectedModel === "custom" || 
    (selectedModel && !OPENROUTER_MODELS.find(m => m.id === selectedModel))
  );

  // CRM-specific state for user configuration
  const [crmUrl, setCrmUrl] = useState((setting?.settings as any)?.url || "");
  const [crmDatabase, setCrmDatabase] = useState((setting?.settings as any)?.database || "");
  const [crmUsername, setCrmUsername] = useState((setting?.settings as any)?.username || "");
  const [crmApiKey, setCrmApiKey] = useState((setting?.settings as any)?.apiKey || "");
  const [crmAccessToken, setCrmAccessToken] = useState((setting?.settings as any)?.accessToken || "");
  const [crmInstanceUrl, setCrmInstanceUrl] = useState((setting?.settings as any)?.instanceUrl || "");
  const [crmConnectionStatus, setCrmConnectionStatus] = useState<any>(null);

  // Test CRM connection
  const testCrmConnection = async () => {
    setIsTestingConnection(true);
    try {
      let endpoint = "";
      let payload: any = {};
      
      if (isOdoo) {
        endpoint = "/api/integrations/test-odoo";
        payload = { url: crmUrl, database: crmDatabase, username: crmUsername, apiKey: crmApiKey };
      } else if (isSalesforce) {
        endpoint = "/api/integrations/test-salesforce";
        payload = { instanceUrl: crmInstanceUrl, accessToken: crmAccessToken };
      } else if (isHubSpot) {
        endpoint = "/api/integrations/test-hubspot";
        payload = { accessToken: crmAccessToken };
      }
      
      const res = await apiRequest("POST", endpoint, payload);
      const data = await res.json();
      setCrmConnectionStatus(data);
      if (isOdoo) setOdooStatus(data);
    } catch (error) {
      const errorData = { status: 'error', message: 'Failed to test connection' };
      setCrmConnectionStatus(errorData);
      if (isOdoo) setOdooStatus(errorData);
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleSave = () => {
    const settingsData: Partial<ApiServiceSettings> = {
      serviceName: serviceKey,
      apiKey: isCrmIntegration ? "user-configured" : apiKey,
      isEnabled,
      baseUrl: serviceDefaults[serviceKey]?.baseUrl
    };

    // Add OpenRouter-specific settings
    if (isOpenRouter) {
      const modelToSave = showCustomModel ? customModel : selectedModel;
      settingsData.settings = { model: modelToSave };
    }
    
    // Add CRM-specific settings
    if (isOdoo) {
      settingsData.settings = {
        url: crmUrl,
        database: crmDatabase,
        username: crmUsername,
        apiKey: crmApiKey
      };
    } else if (isSalesforce) {
      settingsData.settings = {
        instanceUrl: crmInstanceUrl,
        accessToken: crmAccessToken
      };
    } else if (isHubSpot) {
      settingsData.settings = {
        accessToken: crmAccessToken
      };
    }
    
    onSave(settingsData);
    setIsEditing(false);
  };

  const handleToggle = () => {
    if (isCrmIntegration) {
      // For CRM integrations, save immediately when toggling
      const settingsData: Partial<ApiServiceSettings> = {
        serviceName: serviceKey,
        apiKey: "user-configured",
        isEnabled: !isEnabled,
        baseUrl: ""
      };
      
      // Preserve existing CRM settings
      if (isOdoo) {
        settingsData.settings = { url: crmUrl, database: crmDatabase, username: crmUsername, apiKey: crmApiKey };
      } else if (isSalesforce) {
        settingsData.settings = { instanceUrl: crmInstanceUrl, accessToken: crmAccessToken };
      } else if (isHubSpot) {
        settingsData.settings = { accessToken: crmAccessToken };
      }
      
      onSave(settingsData);
      setIsEnabled(!isEnabled);
    } else {
      setIsEnabled(!isEnabled);
    }
  };

  const formatServiceName = (name: string) => {
    return name.charAt(0).toUpperCase() + name.slice(1);
  };

  return (
    <Card className="w-full" data-testid={`card-service-${service.name.toLowerCase()}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              {isOdoo ? <Database className="h-5 w-5" /> : <Key className="h-5 w-5" />}
            </div>
            <div>
              <CardTitle className="flex items-center gap-2">
                {service.name}
                {setting?.isEnabled && (
                  <Badge variant="default" className="text-xs">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Active
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>{service.description}</CardDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(service.website, '_blank')}
            data-testid={`button-visit-${service.name.toLowerCase()}`}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Visit Site
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-medium">Features:</span>
            <ul className="list-disc list-inside mt-1 text-muted-foreground">
              {service.features.slice(0, 3).map((feature, idx) => (
                <li key={idx}>{feature}</li>
              ))}
            </ul>
          </div>
          {setting && (
            <div className="space-y-2">
              <div>
                <span className="font-medium">Requests Used:</span>
                <p className="text-muted-foreground">{setting.requestsUsed || 0}</p>
              </div>
              {setting.lastUsedAt && (
                <div>
                  <span className="font-medium">Last Used:</span>
                  <p className="text-muted-foreground">
                    {new Date(setting.lastUsedAt).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-4 border-t pt-4">
            {!isCrmIntegration ? (
              <div className="space-y-2">
                <Label htmlFor={`apikey-${service.name}`}>API Key</Label>
                <Input
                  id={`apikey-${service.name}`}
                  type="password"
                  placeholder="Enter your API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  data-testid={`input-apikey-${service.name.toLowerCase()}`}
                />
                <p className="text-xs text-muted-foreground">
                  Get your API key from <a href={service.website} target="_blank" rel="noopener noreferrer" className="underline">{service.website}</a>
                </p>
              </div>
            ) : (
              <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Database className="h-5 w-5 text-primary" />
                  <h4 className="font-medium">{service.name} Configuration</h4>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Enter your {service.name} connection details below:
                </p>
                
                {/* Odoo Configuration */}
                {isOdoo && (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="odoo-url">Instance URL</Label>
                      <Input
                        id="odoo-url"
                        placeholder="https://your-company.odoo.com"
                        value={crmUrl}
                        onChange={(e) => setCrmUrl(e.target.value)}
                        data-testid="input-odoo-url"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="odoo-database">Database Name</Label>
                      <Input
                        id="odoo-database"
                        placeholder="your_database"
                        value={crmDatabase}
                        onChange={(e) => setCrmDatabase(e.target.value)}
                        data-testid="input-odoo-database"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="odoo-username">Username / Email</Label>
                      <Input
                        id="odoo-username"
                        placeholder="admin@example.com"
                        value={crmUsername}
                        onChange={(e) => setCrmUsername(e.target.value)}
                        data-testid="input-odoo-username"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="odoo-apikey">API Key / Password</Label>
                      <Input
                        id="odoo-apikey"
                        type="password"
                        placeholder="Your API key or password"
                        value={crmApiKey}
                        onChange={(e) => setCrmApiKey(e.target.value)}
                        data-testid="input-odoo-apikey"
                      />
                      <p className="text-xs text-muted-foreground">
                        Generate an API key from Settings → Users → API Keys in your Odoo instance
                      </p>
                    </div>
                  </div>
                )}

                {/* Salesforce Configuration */}
                {isSalesforce && (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="sf-instance-url">Instance URL</Label>
                      <Input
                        id="sf-instance-url"
                        placeholder="https://your-org.salesforce.com"
                        value={crmInstanceUrl}
                        onChange={(e) => setCrmInstanceUrl(e.target.value)}
                        data-testid="input-salesforce-instance-url"
                      />
                      <p className="text-xs text-muted-foreground">
                        Your Salesforce org URL (e.g., https://na1.salesforce.com or your custom domain)
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sf-access-token">Access Token</Label>
                      <Input
                        id="sf-access-token"
                        type="password"
                        placeholder="Your Salesforce access token"
                        value={crmAccessToken}
                        onChange={(e) => setCrmAccessToken(e.target.value)}
                        data-testid="input-salesforce-access-token"
                      />
                      <p className="text-xs text-muted-foreground">
                        Get your access token from Setup → Apps → Connected Apps or via OAuth flow
                      </p>
                    </div>
                  </div>
                )}

                {/* HubSpot Configuration */}
                {isHubSpot && (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="hs-access-token">Access Token</Label>
                      <Input
                        id="hs-access-token"
                        type="password"
                        placeholder="Your HubSpot private app access token"
                        value={crmAccessToken}
                        onChange={(e) => setCrmAccessToken(e.target.value)}
                        data-testid="input-hubspot-access-token"
                      />
                      <p className="text-xs text-muted-foreground">
                        Create a private app in Settings → Integrations → Private Apps to get your access token
                      </p>
                    </div>
                  </div>
                )}
                
                {/* Connection Status */}
                {(crmConnectionStatus || odooStatus) && (
                  <Alert className={`mt-3 ${(crmConnectionStatus?.status || odooStatus?.status) === 'connected' ? 'border-green-500' : (crmConnectionStatus?.status || odooStatus?.status) === 'error' ? 'border-red-500' : 'border-yellow-500'}`}>
                    <AlertDescription className="flex items-center gap-2">
                      {(crmConnectionStatus?.status || odooStatus?.status) === 'connected' ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (crmConnectionStatus?.status || odooStatus?.status) === 'error' ? (
                        <AlertCircle className="h-4 w-4 text-red-600" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                      )}
                      <div>
                        <div className="font-medium">{crmConnectionStatus?.message || odooStatus?.message}</div>
                        {(crmConnectionStatus?.error || odooStatus?.error) && (
                          <div className="text-xs mt-1 text-red-600">{crmConnectionStatus?.error || odooStatus?.error}</div>
                        )}
                        {(crmConnectionStatus?.database || odooStatus?.database) && (
                          <div className="text-xs mt-1">Database: {crmConnectionStatus?.database || odooStatus?.database} | User: {crmConnectionStatus?.username || odooStatus?.username}</div>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
                
                <Button
                  onClick={testCrmConnection}
                  disabled={isTestingConnection || (isOdoo && (!crmUrl || !crmDatabase || !crmUsername || !crmApiKey)) || (isSalesforce && (!crmInstanceUrl || !crmAccessToken)) || (isHubSpot && !crmAccessToken)}
                  variant="outline"
                  size="sm"
                  className="w-full mt-2"
                  data-testid={`button-test-${service.name.toLowerCase()}-connection`}
                >
                  {isTestingConnection ? "Testing..." : "Test Connection"}
                </Button>
              </div>
            )}

            {/* OpenRouter Model Selection */}
            {isOpenRouter && (
              <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
                <div className="space-y-2">
                  <Label htmlFor={`model-${service.name}`} className="text-sm font-medium">
                    AI Model Selection
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Choose which AI model to use for lead analysis and recommendations
                  </p>
                  
                  {!showCustomModel ? (
                    <div className="space-y-2">
                      <select
                        id={`model-${service.name}`}
                        className="w-full p-2 border rounded-md bg-background"
                        value={selectedModel}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === "custom") {
                            setShowCustomModel(true);
                            setCustomModel("");
                          } else {
                            setSelectedModel(value);
                          }
                        }}
                        data-testid="select-model"
                      >
                        {OPENROUTER_MODELS.map((model) => (
                          <option key={model.id} value={model.id}>
                            {model.name}
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-muted-foreground">
                        Current: <span className="font-medium">{OPENROUTER_MODELS.find(m => m.id === selectedModel)?.name || selectedModel}</span>
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Input
                        id={`custom-model-${service.name}`}
                        placeholder="e.g., openai/gpt-4, anthropic/claude-3-opus"
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                        data-testid="input-custom-model"
                      />
                      <p className="text-xs text-muted-foreground">
                        Enter any model ID from <a href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer" className="underline">OpenRouter models</a>
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShowCustomModel(false);
                          setCustomModel("");
                          setSelectedModel("openai/gpt-4o-mini");
                        }}
                        data-testid="button-back-to-preset"
                      >
                        ← Back to preset models
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Switch
                  id={`enabled-${service.name}`}
                  checked={isEnabled}
                  onCheckedChange={isCrmIntegration ? handleToggle : setIsEnabled}
                  data-testid={`switch-enabled-${service.name.toLowerCase()}`}
                />
                <Label htmlFor={`enabled-${service.name}`}>
                  {isCrmIntegration ? `Enable ${service.name} integration` : "Enable this service"}
                </Label>
              </div>
            </div>

            <div className="flex gap-2">
              <Button 
                onClick={handleSave} 
                disabled={isSaving || 
                  (!isCrmIntegration && !apiKey) || 
                  (isOpenRouter && showCustomModel && !customModel) ||
                  (isOdoo && (!crmUrl || !crmDatabase || !crmUsername || !crmApiKey)) ||
                  (isSalesforce && (!crmInstanceUrl || !crmAccessToken)) ||
                  (isHubSpot && !crmAccessToken)
                }
                data-testid={`button-save-${service.name.toLowerCase()}`}
              >
                {isSaving ? "Saving..." : "Save Settings"}
              </Button>
              {setting && (
                <Button 
                  variant="outline" 
                  onClick={() => setIsEditing(false)}
                  data-testid={`button-cancel-${service.name.toLowerCase()}`}
                >
                  Cancel
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="border-t pt-4 space-y-3">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-green-600" />
                <span className="text-sm text-muted-foreground">API key configured</span>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  data-testid={`button-edit-${service.name.toLowerCase()}`}
                >
                  Edit Settings
                </Button>
                {onDelete && (
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={onDelete}
                    data-testid={`button-delete-${service.name.toLowerCase()}`}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
            
            {/* Show current model for OpenRouter */}
            {isOpenRouter && setting?.settings ? (
              <div className="p-3 bg-muted/30 rounded-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Current AI Model:</span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {(setting.settings as any).model || "openai/gpt-4o-mini"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {OPENROUTER_MODELS.find(m => m.id === (setting.settings as any).model)?.name || "Custom model"}
                </p>
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface SettingsProps {
  userRole: string;
}

export default function Settings({ userRole }: SettingsProps) {
  const { toast } = useToast();
  
  const { data: settings = [], isLoading } = useQuery<ApiServiceSettings[]>({
    queryKey: ["/api/settings/services"],
  });

  const saveSettingMutation = useMutation({
    mutationFn: async (data: Partial<ApiServiceSettings> & { id?: string }) => {
      if (data.id) {
        return apiRequest("PUT", `/api/settings/services/${data.id}`, data);
      } else {
        return apiRequest("POST", "/api/settings/services", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/services"] });
      toast({
        title: "Settings saved",
        description: "API service settings have been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteSettingMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/settings/services/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings/services"] });
      toast({
        title: "Service removed",
        description: "API service has been removed successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove service. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveSetting = (serviceName: string, data: Partial<ApiServiceSettings>) => {
    const existingSetting = settings.find(s => s.serviceName === serviceName);
    saveSettingMutation.mutate({
      ...data,
      id: existingSetting?.id,
    });
  };

  const handleDeleteSetting = (id: string) => {
    deleteSettingMutation.mutate(id);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="space-y-6">
          <div className="h-8 w-48 bg-gray-200 animate-pulse rounded"></div>
          <div className="grid gap-6">
            {[1, 2].map(i => (
              <div key={i} className="h-64 bg-gray-200 animate-pulse rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = userRole === 'admin';
  
  return (
    <div className="container mx-auto px-6 py-8" data-testid="page-settings">
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          {isAdmin ? <SettingsIcon className="h-8 w-8" /> : <Database className="h-8 w-8" />}
          <div>
            <h1 className="text-3xl font-bold" data-testid="text-page-title">
              {isAdmin ? "API Service Settings" : "CRM Integrations"}
            </h1>
            <p className="text-muted-foreground">
              {isAdmin 
                ? "Configure external email discovery services for lead generation"
                : "Connect your CRM systems to sync leads and check for duplicates"
              }
            </p>
          </div>
        </div>

        {isAdmin && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Important:</strong> API keys are stored securely and used only for email discovery. 
              Each service has its own pricing and rate limits. Check their websites for current pricing.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-8">
          {Object.entries(serviceCategories).map(([categoryKey, category]) => {
            // For non-admin users, only show CRM integrations
            if (userRole !== 'admin' && categoryKey !== 'integration') {
              return null;
            }
            
            const categoryServices = Object.entries(serviceDefaults).filter(
              ([, config]) => config.category === categoryKey
            );
            
            if (categoryServices.length === 0) return null;
            
            const CategoryIcon = categoryKey === 'discovery' ? Search : categoryKey === 'linkedin' ? Building2 : categoryKey === 'ai' ? Sparkles : categoryKey === 'integration' ? Database : Mail;
            
            return (
              <div key={categoryKey} className="space-y-4">
                <div className="flex items-center gap-3 pb-2 border-b">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <CategoryIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">{category.title}</h2>
                    <p className="text-sm text-muted-foreground">{category.description}</p>
                  </div>
                </div>
                
                <div className="grid gap-4">
                  {categoryServices.map(([key, config]) => {
                    const setting = settings.find(s => s.serviceName === key);
                    return (
                      <ServiceCard
                        key={key}
                        serviceKey={key}
                        service={config.info}
                        setting={setting}
                        onSave={(data) => handleSaveSetting(key, data)}
                        onDelete={setting ? () => handleDeleteSetting(setting.id) : undefined}
                        isSaving={saveSettingMutation.isPending}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {isAdmin && settings.some(s => s.isEnabled) && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Setup Complete!</strong> You have {settings.filter(s => s.isEnabled).length} API service(s) configured. 
              <br />
              <strong>Workflow:</strong> Use Discovery APIs to find contacts from company domains, then use Email Finder APIs to get specific email addresses for discovered contacts.
            </AlertDescription>
          </Alert>
        )}
        
        {/* AI Lead Finder Configuration - Admin Only */}
        {isAdmin && (
          <div className="mt-12 space-y-4">
            <div className="flex items-center gap-3 pb-2 border-b">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">AI Lead Finder Configuration</h2>
                <p className="text-sm text-muted-foreground">
                  Configure which company attributes the AI should prioritize when recommending similar leads
                </p>
              </div>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>How It Works:</strong> The AI analyzes your existing companies and recommends new similar companies based on the attributes you enable below. 
                Higher weights (0-100%) mean the attribute is more important in finding matches. Make sure you've configured the OpenRouter API above.
              </AlertDescription>
            </Alert>

            <LeadFinderConfigCard />
          </div>
        )}
        
        {/* Future API Integration Guide - Admin Only */}
        {isAdmin && (
          <div className="mt-8 p-4 bg-muted/30 rounded-lg border border-dashed">
            <h3 className="font-medium text-sm mb-2">Adding New API Services</h3>
            <p className="text-xs text-muted-foreground">
              This modular design supports easy integration of additional contact discovery and email verification services. 
              Future services can be categorized and added to expand your lead generation capabilities.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// AI Lead Finder Configuration Component
interface CustomAttribute {
  id: string;
  name: string;
  prompt?: string;
  weight: number;
  enabled: boolean;
}

interface Keyword {
  id: string;
  keyword: string;
  weight: number;
  enabled: boolean;
}

function LeadFinderConfigCard() {
  const { toast } = useToast();
  const [standardAttributes, setStandardAttributes] = useState({
    industry: { enabled: true, weight: 80 },
    companySize: { enabled: true, weight: 70 },
    location: { enabled: false, weight: 50 },
    technology: { enabled: false, weight: 60 },
    businessModel: { enabled: false, weight: 50 }
  });
  const [customAttributes, setCustomAttributes] = useState<CustomAttribute[]>([]);
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [newAttributeName, setNewAttributeName] = useState("");
  const [newAttributePrompt, setNewAttributePrompt] = useState("");
  const [newKeyword, setNewKeyword] = useState("");

  const { data: config, isLoading } = useQuery({
    queryKey: ["/api/lead-finder/config"],
  });

  const saveConfigMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/lead-finder/config", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lead-finder/config"] });
      toast({
        title: "Configuration Saved",
        description: "AI Lead Finder settings have been updated successfully."
      });
    },
    onError: () => {
      toast({
        title: "Failed to Save",
        description: "Could not save configuration. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Initialize from config
  useEffect(() => {
    if (config) {
      if ((config as any).standardAttributes) {
        setStandardAttributes((config as any).standardAttributes);
      }
      if ((config as any).customAttributes) {
        setCustomAttributes((config as any).customAttributes);
      }
      if ((config as any).keywords) {
        setKeywords((config as any).keywords);
      }
    }
  }, [config]);

  const handleSaveConfig = () => {
    saveConfigMutation.mutate({
      standardAttributes,
      customAttributes,
      keywords
    });
  };

  const handleToggleStandardAttribute = (attr: string) => {
    setStandardAttributes(prev => ({
      ...prev,
      [attr]: {
        ...prev[attr as keyof typeof prev],
        enabled: !prev[attr as keyof typeof prev].enabled
      }
    }));
  };

  const handleStandardWeightChange = (attr: string, weight: number) => {
    setStandardAttributes(prev => ({
      ...prev,
      [attr]: {
        ...prev[attr as keyof typeof prev],
        weight
      }
    }));
  };

  const handleAddCustomAttribute = () => {
    if (!newAttributeName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter a name for the custom attribute.",
        variant: "destructive"
      });
      return;
    }

    const newAttr: CustomAttribute = {
      id: `custom-${Date.now()}`,
      name: newAttributeName.trim(),
      prompt: newAttributePrompt.trim() || undefined,
      weight: 50,
      enabled: true
    };

    setCustomAttributes(prev => [...prev, newAttr]);
    setNewAttributeName("");
    setNewAttributePrompt("");
  };

  const handleRemoveCustomAttribute = (id: string) => {
    setCustomAttributes(prev => prev.filter(attr => attr.id !== id));
  };

  const handleToggleCustomAttribute = (id: string) => {
    setCustomAttributes(prev => prev.map(attr => 
      attr.id === id ? { ...attr, enabled: !attr.enabled } : attr
    ));
  };

  const handleCustomWeightChange = (id: string, weight: number) => {
    setCustomAttributes(prev => prev.map(attr => 
      attr.id === id ? { ...attr, weight } : attr
    ));
  };

  const handleAddKeyword = () => {
    if (!newKeyword.trim()) {
      toast({
        title: "Keyword Required",
        description: "Please enter a keyword.",
        variant: "destructive"
      });
      return;
    }

    const newKw: Keyword = {
      id: `keyword-${Date.now()}`,
      keyword: newKeyword.trim(),
      weight: 30,
      enabled: true
    };

    setKeywords(prev => [...prev, newKw]);
    setNewKeyword("");
  };

  const handleRemoveKeyword = (id: string) => {
    setKeywords(prev => prev.filter(kw => kw.id !== id));
  };

  const handleToggleKeyword = (id: string) => {
    setKeywords(prev => prev.map(kw => 
      kw.id === id ? { ...kw, enabled: !kw.enabled } : kw
    ));
  };

  const handleKeywordWeightChange = (id: string, weight: number) => {
    setKeywords(prev => prev.map(kw => 
      kw.id === id ? { ...kw, weight } : kw
    ));
  };

  if (isLoading) {
    return <div className="animate-pulse h-96 bg-muted rounded-lg"></div>;
  }

  return (
    <Card className="p-6">
      <div className="space-y-8">
        {/* Standard Attributes */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Standard Attributes</h3>
          <div className="space-y-4">
            {Object.entries(standardAttributes).map(([key, config]) => (
              <div key={key} className="flex items-center justify-between gap-4 p-4 border rounded-lg">
                <div className="flex items-center gap-4 flex-1">
                  <Switch
                    checked={config.enabled}
                    onCheckedChange={() => handleToggleStandardAttribute(key)}
                    data-testid={`switch-${key}`}
                  />
                  <div className="flex-1">
                    <Label className="text-sm font-medium capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Match companies with similar {key.toLowerCase()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 min-w-[200px]">
                  <Label className="text-sm text-muted-foreground">Weight:</Label>
                  <div className="flex-1">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={config.weight}
                      onChange={(e) => handleStandardWeightChange(key, parseInt(e.target.value))}
                      disabled={!config.enabled}
                      className="w-full"
                      data-testid={`slider-${key}`}
                    />
                  </div>
                  <span className="text-sm font-medium min-w-[3ch]">{config.weight}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Attributes */}
        <div className="pt-6 border-t">
          <h3 className="text-lg font-semibold mb-2">Custom Attributes</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Add your own attributes for the AI to analyze. For example: "VC Funded", "Revenue Range", "Employee Growth Rate", etc.
          </p>
          
          <div className="space-y-4 mb-4">
            {customAttributes.map((attr) => (
              <div key={attr.id} className="flex items-start gap-4 p-4 border rounded-lg">
                <div className="flex items-center gap-4 flex-1">
                  <Switch
                    checked={attr.enabled}
                    onCheckedChange={() => handleToggleCustomAttribute(attr.id)}
                    data-testid={`switch-custom-${attr.id}`}
                  />
                  <div className="flex-1">
                    <Label className="text-sm font-medium">{attr.name}</Label>
                    {attr.prompt && (
                      <p className="text-xs text-muted-foreground mt-1">{attr.prompt}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 min-w-[200px]">
                  <Label className="text-sm text-muted-foreground">Weight:</Label>
                  <div className="flex-1">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={attr.weight}
                      onChange={(e) => handleCustomWeightChange(attr.id, parseInt(e.target.value))}
                      disabled={!attr.enabled}
                      className="w-full"
                      data-testid={`slider-custom-${attr.id}`}
                    />
                  </div>
                  <span className="text-sm font-medium min-w-[3ch]">{attr.weight}%</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveCustomAttribute(attr.id)}
                  data-testid={`button-remove-custom-${attr.id}`}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
            <div className="grid gap-3">
              <div>
                <Label htmlFor="new-attr-name" className="text-sm">Attribute Name</Label>
                <Input
                  id="new-attr-name"
                  placeholder="e.g., VC Funded, Revenue Range"
                  value={newAttributeName}
                  onChange={(e) => setNewAttributeName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustomAttribute()}
                  data-testid="input-new-attribute-name"
                />
              </div>
              <div>
                <Label htmlFor="new-attr-prompt" className="text-sm">
                  AI Prompt (Optional)
                </Label>
                <Input
                  id="new-attr-prompt"
                  placeholder="e.g., Has the company received venture capital funding?"
                  value={newAttributePrompt}
                  onChange={(e) => setNewAttributePrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustomAttribute()}
                  data-testid="input-new-attribute-prompt"
                />
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddCustomAttribute}
              data-testid="button-add-custom-attribute"
            >
              Add Custom Attribute
            </Button>
          </div>
        </div>

        {/* Keywords */}
        <div className="pt-6 border-t">
          <h3 className="text-lg font-semibold mb-2">Keywords</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Add specific keywords or phrases to match. For example: "SaaS", "AI", "Healthcare", "E-commerce", etc.
          </p>
          
          <div className="space-y-3 mb-4">
            {keywords.map((kw) => (
              <div key={kw.id} className="flex items-center gap-4 p-3 border rounded-lg">
                <Switch
                  checked={kw.enabled}
                  onCheckedChange={() => handleToggleKeyword(kw.id)}
                  data-testid={`switch-keyword-${kw.id}`}
                />
                <div className="flex-1">
                  <Label className="text-sm font-medium">{kw.keyword}</Label>
                </div>
                <div className="flex items-center gap-3 min-w-[200px]">
                  <Label className="text-sm text-muted-foreground">Weight:</Label>
                  <div className="flex-1">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={kw.weight}
                      onChange={(e) => handleKeywordWeightChange(kw.id, parseInt(e.target.value))}
                      disabled={!kw.enabled}
                      className="w-full"
                      data-testid={`slider-keyword-${kw.id}`}
                    />
                  </div>
                  <span className="text-sm font-medium min-w-[3ch]">{kw.weight}%</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveKeyword(kw.id)}
                  data-testid={`button-remove-keyword-${kw.id}`}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>

          <div className="flex gap-3 p-4 bg-muted/30 rounded-lg">
            <Input
              placeholder="Enter keyword or phrase"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddKeyword()}
              data-testid="input-new-keyword"
            />
            <Button
              variant="outline"
              onClick={handleAddKeyword}
              data-testid="button-add-keyword"
            >
              Add Keyword
            </Button>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t">
          <Button
            onClick={handleSaveConfig}
            disabled={saveConfigMutation.isPending}
            data-testid="button-save-config"
          >
            {saveConfigMutation.isPending ? "Saving..." : "Save Configuration"}
          </Button>
        </div>
      </div>
    </Card>
  );
}