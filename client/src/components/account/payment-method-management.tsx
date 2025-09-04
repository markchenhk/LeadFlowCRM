import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CreditCard, Plus, Trash2, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

interface PaymentMethod {
  id: string;
  card: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
}

function AddPaymentMethodForm({ onSuccess }: { onSuccess: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const setupIntent = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/account/payment-method/setup");
      return await response.json();
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    try {
      // Get setup intent
      const { clientSecret } = await setupIntent.mutateAsync();
      
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        throw new Error("Card element not found");
      }

      // Confirm setup intent
      const { error } = await stripe.confirmCardSetup(clientSecret, {
        payment_method: {
          card: cardElement,
        },
      });

      if (error) {
        toast({
          title: "Error adding payment method",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Payment method added",
          description: "Your payment method has been added successfully.",
        });
        onSuccess();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add payment method",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 border rounded-md">
        <CardElement
          options={{
            style: {
              base: {
                fontSize: '16px',
                color: '#424770',
                '::placeholder': {
                  color: '#aab7c4',
                },
              },
            },
          }}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button
          type="submit"
          disabled={!stripe || isLoading || setupIntent.isPending}
          data-testid="button-save-payment-method"
        >
          {isLoading || setupIntent.isPending ? "Adding..." : "Add Payment Method"}
        </Button>
      </div>
    </form>
  );
}

export function PaymentMethodManagement() {
  const [isAddingPaymentMethod, setIsAddingPaymentMethod] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch payment methods
  const { data: paymentMethods = [], isLoading } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/account/payment-methods"],
  });

  // Remove payment method mutation
  const removePaymentMethod = useMutation({
    mutationFn: async (paymentMethodId: string) => {
      await apiRequest("DELETE", `/api/account/payment-method/${paymentMethodId}`);
    },
    onSuccess: () => {
      toast({
        title: "Payment method removed",
        description: "Your payment method has been removed successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/account/payment-methods"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove payment method",
        variant: "destructive",
      });
    },
  });

  const handleAddSuccess = () => {
    setIsAddingPaymentMethod(false);
    queryClient.invalidateQueries({ queryKey: ["/api/account/payment-methods"] });
  };

  const getBrandIcon = (brand: string) => {
    // You could add actual brand icons here
    return <CreditCard className="h-4 w-4" />;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Payment Methods</CardTitle>
          <CardDescription>Loading payment methods...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Payment Methods</CardTitle>
            <CardDescription>
              Manage your payment methods for subscriptions
            </CardDescription>
          </div>
          <Dialog open={isAddingPaymentMethod} onOpenChange={setIsAddingPaymentMethod}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-payment-method">
                <Plus className="h-4 w-4 mr-2" />
                Add Payment Method
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Payment Method</DialogTitle>
                <DialogDescription>
                  Add a new payment method to your account
                </DialogDescription>
              </DialogHeader>
              <Elements stripe={stripePromise}>
                <AddPaymentMethodForm onSuccess={handleAddSuccess} />
              </Elements>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {paymentMethods.length === 0 ? (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No payment methods found. Add a payment method to manage your subscriptions.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4">
            {paymentMethods.map((method) => (
              <div
                key={method.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  {getBrandIcon(method.card.brand)}
                  <div>
                    <div className="font-medium capitalize">
                      {method.card.brand} ending in {method.card.last4}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Expires {method.card.exp_month.toString().padStart(2, '0')}/{method.card.exp_year}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">Default</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removePaymentMethod.mutate(method.id)}
                    disabled={removePaymentMethod.isPending}
                    data-testid={`button-remove-payment-method-${method.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}