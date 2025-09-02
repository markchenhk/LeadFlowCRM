import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Settings, Plus, Edit, Trash2, Check, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";

interface SubscriptionPlan {
  id: string;
  name: string;
  displayName: string;
  price: number;
  creditsPerMonth: number;
  features: any;
  isActive: boolean;
  isPopular: boolean;
  billingCycle: string;
  createdAt: string;
  updatedAt: string;
}

interface PlanFormData {
  name: string;
  displayName: string;
  price: number;
  creditsPerMonth: number;
  features: string[];
  isActive: boolean;
  isPopular: boolean;
  billingCycle: string;
}

export default function AdminPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [formData, setFormData] = useState<PlanFormData>({
    name: "",
    displayName: "",
    price: 0,
    creditsPerMonth: 0,
    features: [],
    isActive: true,
    isPopular: false,
    billingCycle: "monthly"
  });

  // Check if user is admin
  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="text-center py-8">
            <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
            <p className="text-muted-foreground">You don't have admin permissions to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Fetch subscription plans
  const { data: plans = [], isLoading } = useQuery<SubscriptionPlan[]>({
    queryKey: ["/api/subscription-plans"],
  });

  // Create subscription plan mutation
  const createPlan = useMutation({
    mutationFn: async (planData: PlanFormData) => {
      return await apiRequest("POST", "/api/admin/subscription-plans", {
        ...planData,
        features: { features: planData.features }
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Subscription plan created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription-plans"] });
      setIsCreateDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create subscription plan",
        variant: "destructive",
      });
    },
  });

  // Update subscription plan mutation
  const updatePlan = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<PlanFormData> }) => {
      return await apiRequest("PUT", `/api/admin/subscription-plans/${id}`, {
        ...updates,
        features: updates.features ? { features: updates.features } : undefined
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Subscription plan updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription-plans"] });
      setEditingPlan(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update subscription plan",
        variant: "destructive",
      });
    },
  });

  // Delete subscription plan mutation
  const deletePlan = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/admin/subscription-plans/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Subscription plan deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription-plans"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete subscription plan",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      displayName: "",
      price: 0,
      creditsPerMonth: 0,
      features: [],
      isActive: true,
      isPopular: false,
      billingCycle: "monthly"
    });
  };

  const handleCreatePlan = () => {
    setEditingPlan(null);
    resetForm();
    setIsCreateDialogOpen(true);
  };

  const handleEditPlan = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      displayName: plan.displayName,
      price: plan.price,
      creditsPerMonth: plan.creditsPerMonth,
      features: Array.isArray(plan.features) ? plan.features : plan.features?.features || [],
      isActive: plan.isActive,
      isPopular: plan.isPopular,
      billingCycle: plan.billingCycle
    });
    setIsCreateDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingPlan) {
      updatePlan.mutate({ id: editingPlan.id, updates: formData });
    } else {
      createPlan.mutate(formData);
    }
  };

  const handleDeletePlan = (id: string) => {
    if (window.confirm("Are you sure you want to delete this subscription plan?")) {
      deletePlan.mutate(id);
    }
  };

  const addFeature = () => {
    setFormData(prev => ({
      ...prev,
      features: [...prev.features, ""]
    }));
  };

  const updateFeature = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.map((feature, i) => i === index ? value : feature)
    }));
  };

  const removeFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Manage subscription plans and platform settings
          </p>
        </div>
        <Button onClick={handleCreatePlan} data-testid="button-create-plan">
          <Plus className="w-4 h-4 mr-2" />
          Create Plan
        </Button>
      </div>

      {/* Subscription Plans Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Subscription Plans
          </CardTitle>
          <CardDescription>
            Manage available subscription plans, pricing, and features
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <Card key={plan.id} className="relative">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{plan.displayName}</CardTitle>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant={plan.isActive ? "default" : "secondary"}>
                          {plan.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {plan.isPopular && (
                          <Badge variant="outline">Popular</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditPlan(plan)}
                        data-testid={`button-edit-${plan.name}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeletePlan(plan.id)}
                        data-testid={`button-delete-${plan.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold mb-2">
                    ${plan.price}
                    <span className="text-sm font-normal text-muted-foreground">
                      /{plan.billingCycle === "monthly" ? "mo" : "yr"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    {plan.creditsPerMonth} credits per month
                  </p>
                  <div className="space-y-2">
                    {(Array.isArray(plan.features) ? plan.features : plan.features?.features || []).map((feature: string, index: number) => (
                      <div key={index} className="flex items-center text-sm">
                        <Check className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                        {feature}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Plan Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPlan ? "Edit Subscription Plan" : "Create Subscription Plan"}
            </DialogTitle>
            <DialogDescription>
              {editingPlan 
                ? "Update the subscription plan details below."
                : "Fill in the details to create a new subscription plan."
              }
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Plan Name (ID)</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="starter, pro, enterprise"
                  required
                  data-testid="input-plan-name"
                />
              </div>
              
              <div>
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  value={formData.displayName}
                  onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                  placeholder="Starter Plan"
                  required
                  data-testid="input-display-name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) }))}
                  placeholder="9.99"
                  required
                  data-testid="input-price"
                />
              </div>
              
              <div>
                <Label htmlFor="creditsPerMonth">Credits Per Month</Label>
                <Input
                  id="creditsPerMonth"
                  type="number"
                  value={formData.creditsPerMonth}
                  onChange={(e) => setFormData(prev => ({ ...prev, creditsPerMonth: parseInt(e.target.value) }))}
                  placeholder="100"
                  required
                  data-testid="input-credits"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="billingCycle">Billing Cycle</Label>
              <Select
                value={formData.billingCycle}
                onValueChange={(value) => setFormData(prev => ({ ...prev, billingCycle: value }))}
              >
                <SelectTrigger data-testid="select-billing-cycle">
                  <SelectValue placeholder="Select billing cycle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                  data-testid="checkbox-active"
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isPopular"
                  checked={formData.isPopular}
                  onChange={(e) => setFormData(prev => ({ ...prev, isPopular: e.target.checked }))}
                  data-testid="checkbox-popular"
                />
                <Label htmlFor="isPopular">Popular</Label>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <Label>Features</Label>
                <Button type="button" variant="outline" size="sm" onClick={addFeature} data-testid="button-add-feature">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Feature
                </Button>
              </div>
              <div className="space-y-2">
                {formData.features.map((feature, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      value={feature}
                      onChange={(e) => updateFeature(index, e.target.value)}
                      placeholder="Enter feature description"
                      data-testid={`input-feature-${index}`}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeFeature(index)}
                      data-testid={`button-remove-feature-${index}`}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateDialogOpen(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createPlan.isPending || updatePlan.isPending}
                data-testid="button-submit-plan"
              >
                {editingPlan ? "Update Plan" : "Create Plan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}