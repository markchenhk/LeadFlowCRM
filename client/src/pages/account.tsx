import { useState } from "react";
import { User, Shield, CreditCard, BarChart3, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CreditUsageDashboard } from "../components/account/credit-usage-dashboard";
import { BillingManagement } from "../components/account/billing-management";

interface UserWithCredits {
  id: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  credits: number;
  subscriptionPlan: string;
  subscriptionStatus: string;
  billingCycle: string;
  role: string;
  creditThreshold: number;
  autoRefill: boolean;
}

interface UserPreferences {
  lowCreditNotification: boolean;
  lowCreditThreshold: number;
  emailNotifications: boolean;
  marketingEmails: boolean;
  timezone: string;
  language: string;
  theme: string;
}

export default function AccountPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('account');

  // Fetch user details with credits
  const { data: userDetails, isLoading: isLoadingProfile } = useQuery<UserWithCredits>({
    queryKey: ["/api/account/profile"],
    enabled: !!user,
  });

  // Fetch user preferences
  const { data: preferences, isLoading: isLoadingPreferences } = useQuery<UserPreferences>({
    queryKey: ["/api/account/preferences"],
    enabled: !!user,
  });

  // Show loading state while authenticating or loading essential data
  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">
            {isLoading ? "Loading..." : "Please log in to access your account"}
          </p>
        </div>
      </div>
    );
  }

  // Show loading state while data is being fetched
  if (isLoadingProfile || isLoadingPreferences) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="h-8 w-64 bg-gray-200 animate-pulse rounded mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="h-96 bg-gray-200 animate-pulse rounded"></div>
              </div>
              <div className="space-y-6">
                <div className="h-48 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-48 bg-gray-200 animate-pulse rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Update profile mutation
  const updateProfile = useMutation({
    mutationFn: async (updates: Partial<UserWithCredits>) => {
      return await apiRequest("PUT", "/api/account/profile", updates);
    },
    onSuccess: () => {
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/account/profile"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  // Update preferences mutation
  const updatePreferences = useMutation({
    mutationFn: async (updates: Partial<UserPreferences>) => {
      return await apiRequest("PUT", "/api/account/preferences", updates);
    },
    onSuccess: () => {
      toast({
        title: "Preferences updated",
        description: "Your preferences have been saved.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/account/preferences"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update preferences",
        variant: "destructive",
      });
    },
  });

  // Change password mutation
  const changePassword = useMutation({
    mutationFn: async (passwordData: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
      return await apiRequest("PUT", "/api/account/password", passwordData);
    },
    onSuccess: () => {
      toast({
        title: "Password changed",
        description: "Your password has been changed successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to change password",
        variant: "destructive",
      });
    },
  });

  if (isLoading || !user) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="h-96 bg-gray-200 rounded"></div>
            <div className="md:col-span-3 h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  const handleProfileSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const updates = {
      email: formData.get("email") as string,
      firstName: formData.get("firstName") as string,
      lastName: formData.get("lastName") as string,
    };
    updateProfile.mutate(updates);
  };

  const handlePreferencesSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const updates = {
      emailNotifications: formData.get("emailNotifications") === "on",
      marketingEmails: formData.get("marketingEmails") === "on",
      timezone: formData.get("timezone") as string,
      language: formData.get("language") as string,
      theme: formData.get("theme") as string,
    };
    updatePreferences.mutate(updates);
  };

  const handlePasswordSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const currentPassword = formData.get("currentPassword") as string;
    const newPassword = formData.get("newPassword") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        title: "Error",
        description: "Please fill in all password fields",
        variant: "destructive",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 8) {
      toast({
        title: "Error",
        description: "Password must be at least 8 characters long",
        variant: "destructive",
      });
      return;
    }

    changePassword.mutate({ currentPassword, newPassword, confirmPassword });
    
    // Reset form
    e.currentTarget.reset();
  };

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Account Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        <Card className="md:col-span-1">
          <CardContent className="p-0">
            <nav className="space-y-2">
              <Button
                variant={activeTab === 'account' ? 'secondary' : 'ghost'}
                className="w-full justify-start"
                onClick={() => setActiveTab('account')}
                data-testid="nav-account"
              >
                <User className="mr-2 h-4 w-4" />
                Account
              </Button>
              
              <Button
                variant={activeTab === 'security' ? 'secondary' : 'ghost'}
                className="w-full justify-start"
                onClick={() => setActiveTab('security')}
                data-testid="nav-security"
              >
                <Shield className="mr-2 h-4 w-4" />
                Security
              </Button>
              
              <Button
                variant={activeTab === 'billing' ? 'secondary' : 'ghost'}
                className="w-full justify-start"
                onClick={() => setActiveTab('billing')}
                data-testid="nav-billing"
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Billing
              </Button>
              
              <Button
                variant={activeTab === 'credit-usage' ? 'secondary' : 'ghost'}
                className="w-full justify-start"
                onClick={() => setActiveTab('credit-usage')}
                data-testid="nav-credit-usage"
              >
                <BarChart3 className="mr-2 h-4 w-4" />
                Credit usage
              </Button>
              
              <Separator className="my-4" />
              
              <Button
                variant={activeTab === 'delete' ? 'secondary' : 'ghost'}
                className="w-full justify-start text-destructive"
                onClick={() => setActiveTab('delete')}
                data-testid="nav-delete"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete account
              </Button>
            </nav>
          </CardContent>
        </Card>

        {/* Main Content */}
        <div className="md:col-span-3">
          {activeTab === 'account' && (
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>
                  Update your personal information and contact details.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleProfileSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        name="firstName"
                        defaultValue={userDetails?.firstName || ""}
                        data-testid="input-firstName"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        name="lastName"
                        defaultValue={userDetails?.lastName || ""}
                        data-testid="input-lastName"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      defaultValue={userDetails?.email || ""}
                      data-testid="input-email"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      value={userDetails?.username || ""}
                      disabled
                      className="bg-muted"
                      data-testid="input-username"
                    />
                    <p className="text-sm text-muted-foreground">
                      Username cannot be changed.
                    </p>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Credit Settings</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Current Credits</Label>
                        <div className="text-2xl font-bold text-green-600" data-testid="text-credits">
                          {userDetails?.credits || 0}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Subscription Plan</Label>
                        <div className="text-sm font-medium capitalize" data-testid="text-plan">
                          {userDetails?.subscriptionPlan || "Free"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="autoRefill"
                        checked={userDetails?.autoRefill || false}
                        onCheckedChange={(checked) => 
                          updateProfile.mutate({ autoRefill: checked })
                        }
                        data-testid="switch-autoRefill"
                      />
                      <Label htmlFor="autoRefill">Auto-refill credits</Label>
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    disabled={updateProfile.isPending}
                    data-testid="button-save-profile"
                  >
                    {updateProfile.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {activeTab === 'credit-usage' && (
            <CreditUsageDashboard />
          )}

          {activeTab === 'billing' && (
            <BillingManagement />
          )}

          {activeTab === 'security' && (
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>
                  Manage your password and security preferences.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium mb-4">Change Password</h3>
                    <form onSubmit={handlePasswordSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="currentPassword">Current Password</Label>
                        <Input
                          id="currentPassword"
                          name="currentPassword"
                          type="password"
                          required
                          data-testid="input-currentPassword"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="newPassword">New Password</Label>
                        <Input
                          id="newPassword"
                          name="newPassword"
                          type="password"
                          required
                          minLength={8}
                          data-testid="input-newPassword"
                        />
                        <p className="text-sm text-muted-foreground">
                          Password must be at least 8 characters long
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <Input
                          id="confirmPassword"
                          name="confirmPassword"
                          type="password"
                          required
                          minLength={8}
                          data-testid="input-confirmPassword"
                        />
                      </div>
                      <Button 
                        type="submit" 
                        disabled={changePassword.isPending}
                        data-testid="button-change-password"
                      >
                        {changePassword.isPending ? "Changing Password..." : "Change Password"}
                      </Button>
                    </form>
                  </div>

                  <Separator />

                  <div>
                    <h3 className="text-lg font-medium mb-4">Notification Preferences</h3>
                    <form onSubmit={handlePreferencesSubmit} className="space-y-4">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="emailNotifications"
                          name="emailNotifications"
                          defaultChecked={preferences?.emailNotifications ?? true}
                          data-testid="switch-emailNotifications"
                        />
                        <Label htmlFor="emailNotifications">Email notifications</Label>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="marketingEmails"
                          name="marketingEmails"
                          defaultChecked={preferences?.marketingEmails ?? false}
                          data-testid="switch-marketingEmails"
                        />
                        <Label htmlFor="marketingEmails">Marketing emails</Label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="timezone">Timezone</Label>
                          <Select name="timezone" defaultValue={preferences?.timezone || "UTC"}>
                            <SelectTrigger data-testid="select-timezone">
                              <SelectValue placeholder="Select timezone" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="UTC">UTC</SelectItem>
                              <SelectItem value="America/New_York">Eastern Time</SelectItem>
                              <SelectItem value="America/Chicago">Central Time</SelectItem>
                              <SelectItem value="America/Denver">Mountain Time</SelectItem>
                              <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                              <SelectItem value="Europe/London">London</SelectItem>
                              <SelectItem value="Europe/Paris">Paris</SelectItem>
                              <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="language">Language</Label>
                          <Select name="language" defaultValue={preferences?.language || "en"}>
                            <SelectTrigger data-testid="select-language">
                              <SelectValue placeholder="Select language" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="en">English</SelectItem>
                              <SelectItem value="es">Spanish</SelectItem>
                              <SelectItem value="fr">French</SelectItem>
                              <SelectItem value="de">German</SelectItem>
                              <SelectItem value="zh">Chinese</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Button 
                        type="submit" 
                        disabled={updatePreferences.isPending}
                        data-testid="button-save-preferences"
                      >
                        {updatePreferences.isPending ? "Saving..." : "Save Preferences"}
                      </Button>
                    </form>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}


          {activeTab === 'delete' && (
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="text-destructive">Delete Account</CardTitle>
                <CardDescription>
                  Permanently delete your account and all associated data. This action cannot be undone.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-md">
                    <h4 className="font-semibold text-destructive mb-2">Warning: This action is irreversible</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• All your contacts and companies will be permanently deleted</li>
                      <li>• Your subscription will be cancelled immediately</li>
                      <li>• Any remaining credits will be forfeited</li>
                      <li>• You will no longer have access to your data</li>
                    </ul>
                  </div>
                  
                  <Button 
                    variant="destructive" 
                    className="w-full"
                    data-testid="button-delete-account"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete My Account
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}