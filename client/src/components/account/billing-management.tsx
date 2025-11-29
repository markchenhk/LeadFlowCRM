import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CreditCard, Calendar, Check, X, AlertTriangle, Bitcoin, Wallet } from "lucide-react";
import { SiPaypal } from "react-icons/si";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, addMonths, addYears, isBefore } from 'date-fns';
import { PaymentMethodManagement } from "./payment-method-management";

interface SubscriptionPlan {
  id: string;
  name: string;
  displayName: string;
  creditsPerMonth: number;
  price: string;
  billingCycle: 'monthly' | 'yearly';
  features: string[] | { features: string[] };
  isActive: boolean;
}

interface UserSubscription {
  user: {
    id: string;
    subscriptionPlan: string;
    subscriptionStatus: string;
    billingCycle: string;
    credits: number;
    creditThreshold: number;
    autoRefill: boolean;
    subscriptionEndsAt?: string;
  };
  plan?: SubscriptionPlan;
}

interface BillingRecord {
  id: string;
  amount: string;
  currency: string;
  status: string;
  billingDate: string;
  periodStart: string;
  periodEnd: string;
  paymentMethod?: string;
  subscriptionPlan?: {
    displayName: string;
  };
}

interface PaymentMethodsAvailable {
  card: { enabled: boolean; name: string };
  paypal: { enabled: boolean; name: string };
  crypto: { enabled: boolean; name: string; currencies: string[] };
}

export function BillingManagement() {
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [selectedCycle, setSelectedCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'paypal' | 'crypto'>('card');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch current subscription
  const { data: subscription, isLoading: isLoadingSubscription, error: subscriptionError } = useQuery<UserSubscription>({
    queryKey: ["/api/account/subscription"],
    retry: false,
    queryFn: async () => {
      const response = await fetch('/api/account/subscription', {
        credentials: 'include'
      });
      
      if (response.status === 401) {
        // Return null for unauthenticated instead of throwing
        return null;
      }
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return response.json();
    }
  });

  // Fetch available plans
  const { data: plans = [], isLoading: isLoadingPlans } = useQuery<SubscriptionPlan[]>({
    queryKey: ["/api/subscription-plans"],
  });

  // Fetch billing history
  const { data: billingHistory = [], isLoading: isLoadingBillingHistory } = useQuery<BillingRecord[]>({
    queryKey: ["/api/account/billing-history"],
  });

  // Fetch available payment methods
  const { data: availablePaymentMethods } = useQuery<PaymentMethodsAvailable>({
    queryKey: ["/api/payment-methods/available"],
  });

  // Create Stripe checkout session
  const createCheckout = useMutation({
    mutationFn: async (planData: { planName: string; billingCycle: string }) => {
      const response = await apiRequest("POST", "/api/account/subscription/create-checkout", planData);
      return await response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe checkout
      if (data.sessionUrl) {
        // Use window.open to bypass CSP restrictions in iframe environments
        const newWindow = window.open(data.sessionUrl, '_blank', 'noopener,noreferrer');
        if (!newWindow) {
          // Fallback: try direct assignment
          window.location.href = data.sessionUrl;
        }
      } else {
        toast({
          title: "Error",
          description: "Failed to get checkout URL from server",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create checkout session",
        variant: "destructive",
      });
    },
  });

  // Cancel subscription mutation
  const cancelSubscription = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/account/subscription/cancel");
    },
    onSuccess: () => {
      toast({
        title: "Subscription cancelled",
        description: "Your subscription has been cancelled. You can continue using your current plan until the end of the billing period.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/account/subscription"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel subscription",
        variant: "destructive",
      });
    },
  });

  // Create PayPal checkout session
  const createPayPalCheckout = useMutation({
    mutationFn: async (planData: { planName: string; billingCycle: string }) => {
      const response = await apiRequest("POST", "/api/account/subscription/paypal-checkout", planData);
      return await response.json();
    },
    onSuccess: (data) => {
      if (data.approvalUrl) {
        const newWindow = window.open(data.approvalUrl, '_blank', 'noopener,noreferrer');
        if (!newWindow) {
          window.location.href = data.approvalUrl;
        }
        toast({
          title: "PayPal checkout initiated",
          description: "Complete your payment in the PayPal window.",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to create PayPal payment",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "PayPal payments are not available",
        variant: "destructive",
      });
    },
  });

  // Capture PayPal payment
  const capturePayPalPayment = useMutation({
    mutationFn: async (data: { orderId: string; planName: string; billingCycle: string }) => {
      const response = await apiRequest("POST", "/api/account/subscription/paypal-capture", data);
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Payment successful!",
        description: data.message || "Your subscription has been activated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/account/subscription"] });
      window.history.replaceState({}, document.title, "/account");
    },
    onError: (error: any) => {
      toast({
        title: "Payment failed",
        description: error.message || "Failed to capture PayPal payment",
        variant: "destructive",
      });
    },
  });

  // Create crypto checkout session
  const createCryptoCheckout = useMutation({
    mutationFn: async (planData: { planName: string; billingCycle: string }) => {
      const response = await apiRequest("POST", "/api/account/subscription/crypto-checkout", planData);
      return await response.json();
    },
    onSuccess: (data) => {
      if (data.hostedUrl) {
        const newWindow = window.open(data.hostedUrl, '_blank', 'noopener,noreferrer');
        if (!newWindow) {
          window.location.href = data.hostedUrl;
        }
        toast({
          title: "Crypto payment initiated",
          description: "Complete your payment in the Coinbase Commerce window. Supported: BTC, ETH, USDC, and more.",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to create crypto payment",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Crypto payments are not available",
        variant: "destructive",
      });
    },
  });

  // Confirm subscription after successful payment
  const confirmSubscription = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await apiRequest("POST", "/api/account/subscription/confirm", { sessionId });
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Payment successful!",
        description: "Your subscription has been activated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/account/subscription"] });
      // Clean up URL
      window.history.replaceState({}, document.title, "/account");
    },
    onError: (error: any) => {
      toast({
        title: "Payment confirmation failed",
        description: error.message || "Failed to confirm payment",
        variant: "destructive",
      });
    },
  });

  // Update billing settings mutation
  const updateBillingSettings = useMutation({
    mutationFn: async (settings: { autoRefill: boolean; creditThreshold: number }) => {
      return await apiRequest("PUT", "/api/account/billing-settings", settings);
    },
    onSuccess: () => {
      toast({
        title: "Settings updated",
        description: "Your billing settings have been updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/account/subscription"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update settings",
        variant: "destructive",
      });
    },
  });

  // Handle successful payment return from Stripe or PayPal
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');
    const paypalOrderId = urlParams.get('paypal_order_id');
    const planName = urlParams.get('plan');
    const billingCycle = urlParams.get('cycle');
    
    if (sessionId && !confirmSubscription.isPending) {
      confirmSubscription.mutate(sessionId);
    }
    
    if (paypalOrderId && planName && billingCycle && !capturePayPalPayment.isPending) {
      capturePayPalPayment.mutate({ 
        orderId: paypalOrderId, 
        planName, 
        billingCycle 
      });
    }
  }, [confirmSubscription, capturePayPalPayment]);

  const user = subscription?.user;
  const currentPlan = subscription?.plan;
  const isFreePlan = user?.subscriptionPlan === 'free';

  // Filter plans by billing cycle
  const filteredPlans = plans.filter(plan => plan.billingCycle === selectedCycle);

  const handlePlanUpgrade = (planName: string) => {
    if (paymentMethod === 'crypto') {
      createCryptoCheckout.mutate({ planName, billingCycle: selectedCycle });
    } else if (paymentMethod === 'paypal') {
      createPayPalCheckout.mutate({ planName, billingCycle: selectedCycle });
    } else {
      createCheckout.mutate({ planName, billingCycle: selectedCycle });
    }
  };

  const isCheckoutPending = createCheckout.isPending || createCryptoCheckout.isPending || createPayPalCheckout.isPending || capturePayPalPayment.isPending;

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'cancelled': return 'secondary';
      case 'expired': return 'destructive';
      default: return 'outline';
    }
  };

  const getPaymentStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'paid': return 'default';
      case 'pending': return 'secondary';
      case 'failed': return 'destructive';
      case 'refunded': return 'outline';
      default: return 'secondary';
    }
  };

  // Show loading state while plans are loading (subscription can be null if not authenticated)
  // But don't show loading if checkout is in progress
  if (isLoadingPlans && !isCheckoutPending) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="h-6 w-48 bg-gray-200 animate-pulse rounded"></div>
            <div className="h-4 w-32 bg-gray-200 animate-pulse rounded mt-2"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="h-4 w-full bg-gray-200 animate-pulse rounded"></div>
              <div className="h-4 w-3/4 bg-gray-200 animate-pulse rounded"></div>
              <div className="h-4 w-1/2 bg-gray-200 animate-pulse rounded"></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="h-6 w-48 bg-gray-200 animate-pulse rounded"></div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="border rounded-lg p-6">
                  <div className="h-6 w-24 bg-gray-200 animate-pulse rounded mb-4"></div>
                  <div className="h-8 w-16 bg-gray-200 animate-pulse rounded mb-2"></div>
                  <div className="space-y-2">
                    <div className="h-4 w-full bg-gray-200 animate-pulse rounded"></div>
                    <div className="h-4 w-3/4 bg-gray-200 animate-pulse rounded"></div>
                  </div>
                  <div className="h-10 w-full bg-gray-200 animate-pulse rounded mt-6"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Plan Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Your current plan</CardTitle>
              <CardDescription>
                {currentPlan?.displayName || 'Free Plan'}
              </CardDescription>
            </div>
            <Badge variant={getStatusBadgeVariant(user?.subscriptionStatus || 'active')}>
              {user?.subscriptionStatus || 'Active'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-2xl font-bold">
                {(currentPlan?.creditsPerMonth) || (user?.subscriptionPlan === 'free' ? 50 : 0)} credits / mo
              </div>
              <div className="text-sm text-muted-foreground">
                ${currentPlan?.price || '0'} / {user?.billingCycle || 'month'}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex gap-2">
                {!isFreePlan && (
                  <Button
                    variant="ghost"
                    onClick={() => cancelSubscription.mutate()}
                    disabled={cancelSubscription.isPending}
                    data-testid="button-cancel-plan"
                  >
                    Cancel Plan
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Billing Cycle Toggle */}
      <Card>
        <CardHeader>
          <CardTitle>Available Plans</CardTitle>
          <CardDescription>
            Choose the plan that best fits your needs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-6 mb-6">
            <div className="flex items-center space-x-4">
              <Label htmlFor="monthly" className={selectedCycle === 'monthly' ? 'font-semibold' : ''}>
                Monthly
              </Label>
              <Switch
                id="billing-cycle"
                checked={selectedCycle === 'yearly'}
                onCheckedChange={(checked) => setSelectedCycle(checked ? 'yearly' : 'monthly')}
                data-testid="switch-billing-cycle"
              />
              <Label htmlFor="yearly" className={selectedCycle === 'yearly' ? 'font-semibold' : ''}>
                Yearly <Badge variant="secondary" className="ml-1">Save 20%</Badge>
              </Label>
            </div>

            <div className="w-full max-w-lg">
              <Label className="text-sm font-medium mb-3 block text-center">Payment Method</Label>
              <RadioGroup
                value={paymentMethod}
                onValueChange={(value: 'card' | 'paypal' | 'crypto') => setPaymentMethod(value)}
                className="flex flex-wrap justify-center gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="card" id="payment-card" data-testid="radio-payment-card" />
                  <Label htmlFor="payment-card" className="flex items-center gap-2 cursor-pointer">
                    <CreditCard className="h-4 w-4" />
                    <span>Card</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem 
                    value="paypal" 
                    id="payment-paypal"
                    disabled={!availablePaymentMethods?.paypal?.enabled}
                    data-testid="radio-payment-paypal"
                  />
                  <Label 
                    htmlFor="payment-paypal" 
                    className={`flex items-center gap-2 cursor-pointer ${!availablePaymentMethods?.paypal?.enabled ? 'opacity-50' : ''}`}
                  >
                    <SiPaypal className="h-4 w-4 text-[#003087]" />
                    <span>PayPal</span>
                    {!availablePaymentMethods?.paypal?.enabled && (
                      <Badge variant="outline" className="text-xs">Not Available</Badge>
                    )}
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem 
                    value="crypto" 
                    id="payment-crypto" 
                    disabled={!availablePaymentMethods?.crypto?.enabled}
                    data-testid="radio-payment-crypto"
                  />
                  <Label 
                    htmlFor="payment-crypto" 
                    className={`flex items-center gap-2 cursor-pointer ${!availablePaymentMethods?.crypto?.enabled ? 'opacity-50' : ''}`}
                  >
                    <Bitcoin className="h-4 w-4" />
                    <span>Crypto</span>
                    {!availablePaymentMethods?.crypto?.enabled && (
                      <Badge variant="outline" className="text-xs">Coming Soon</Badge>
                    )}
                  </Label>
                </div>
              </RadioGroup>
              {paymentMethod === 'crypto' && availablePaymentMethods?.crypto?.enabled && (
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Accepts: {availablePaymentMethods.crypto.currencies.slice(0, 5).join(', ')} and more
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredPlans.map((plan) => {
              const isCurrentPlan = plan.name === user?.subscriptionPlan;
              
              return (
                <Card key={plan.id} className={`relative ${isCurrentPlan ? 'border-primary' : ''}`}>
                  {isCurrentPlan && (
                    <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                      Current Plan
                    </Badge>
                  )}
                  
                  <CardHeader className="text-center">
                    <CardTitle>{plan.displayName}</CardTitle>
                    <div className="text-3xl font-bold">
                      ${plan.price}
                      <span className="text-sm font-normal text-muted-foreground">
                        /{selectedCycle === 'monthly' ? 'mo' : 'yr'}
                      </span>
                    </div>
                    <CardDescription>
                      {plan.creditsPerMonth} credits per month
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent>
                    <ul className="space-y-2 mb-6">
                      {(Array.isArray(plan.features) ? plan.features : plan.features?.features || []).map((feature: string, index: number) => (
                        <li key={index} className="flex items-center text-sm">
                          <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    
                    <Button
                      className="w-full"
                      variant={isCurrentPlan ? "outline" : "default"}
                      disabled={isCurrentPlan || isCheckoutPending}
                      onClick={() => handlePlanUpgrade(plan.name)}
                      data-testid={`button-select-plan-${plan.name}`}
                    >
                      {isCheckoutPending ? (
                        <>
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
                          Processing...
                        </>
                      ) : isCurrentPlan ? 'Current Plan' : (
                        <>
                          {paymentMethod === 'crypto' ? (
                            <>
                              <Bitcoin className="h-4 w-4 mr-2" />
                              Pay with Crypto
                            </>
                          ) : paymentMethod === 'paypal' ? (
                            <>
                              <SiPaypal className="h-4 w-4 mr-2" />
                              Pay with PayPal
                            </>
                          ) : 'Select Plan'}
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Billing Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <CardDescription>
            Manage your billing preferences and notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <h3 className="font-medium mb-4">Low Credit Notification</h3>
              <Select
                defaultValue={`${user?.creditThreshold || 20}`}
                onValueChange={(value) => 
                  updateBillingSettings.mutate({ 
                    autoRefill: user?.autoRefill || false, 
                    creditThreshold: parseInt(value) 
                  })
                }
              >
                <SelectTrigger className="w-48" data-testid="select-credit-threshold">
                  <SelectValue placeholder="Select threshold" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">Alert me when below 10% (5 credits for Free)</SelectItem>
                  <SelectItem value="10">Alert me when below 20% (10 credits for Free)</SelectItem>
                  <SelectItem value="25">Alert me when below 5% (25 credits for Starter)</SelectItem>
                  <SelectItem value="50">Alert me when below 10% (50 credits for Starter)</SelectItem>
                  <SelectItem value="100">Alert me when below 5% (100 credits for Professional)</SelectItem>
                  <SelectItem value="200">Alert me when below 10% (200 credits for Professional)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <h3 className="font-medium mb-4">Auto-Refill Credits</h3>
              <div className="flex items-center space-x-2">
                <Switch
                  id="auto-refill"
                  checked={user?.autoRefill || false}
                  onCheckedChange={(checked) => 
                    updateBillingSettings.mutate({ 
                      autoRefill: checked, 
                      creditThreshold: user?.creditThreshold || 20 
                    })
                  }
                  disabled={updateBillingSettings.isPending}
                  data-testid="switch-auto-refill"
                />
                <Label htmlFor="auto-refill">Disabled</Label>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Whenever your credit balance drops below the set limit, your plan ({currentPlan?.creditsPerMonth || 400} credits / mo - ${currentPlan?.price || '29'} / mo) will automatically restart.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Methods */}
      <PaymentMethodManagement />

      {/* Billing History */}
      <Card>
        <CardHeader>
          <CardTitle>Billing History</CardTitle>
          <CardDescription>
            View your past invoices and payments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {billingHistory.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No billing history found
              </div>
            ) : (
              billingHistory.map((record) => (
                <div key={record.id} className="flex items-center justify-between py-3 border-b last:border-0">
                  <div>
                    <div className="font-medium">
                      {record.subscriptionPlan?.displayName || 'Subscription'}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(parseISO(record.billingDate), 'MMM dd, yyyy')} • 
                      {record.paymentMethod && ` ${record.paymentMethod}`}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Period: {format(parseISO(record.periodStart), 'MMM dd')} - {format(parseISO(record.periodEnd), 'MMM dd, yyyy')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">
                      ${record.amount} {record.currency}
                    </div>
                    <Badge variant={getPaymentStatusBadgeVariant(record.status)} className="capitalize">
                      {record.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}