import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, 
  Plus, 
  Search, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  UserPlus,
  Shield,
  User as UserIcon,
  Key,
  Activity,
  CreditCard,
  UserCheck,
  UserX,
  Eye,
  Calendar,
  DollarSign,
  Filter
} from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import type { User } from "@shared/schema";

interface EnhancedUser extends Omit<User, 'subscriptionPlan'> {
  subscriptionPlan?: {
    name: string;
    displayName: string;
    price: number;
    creditsPerMonth: number;
  } | string | null;
  creditBalance: number;
}

interface UserActivity {
  lastLogin?: string;
  totalLogins: number;
  creditsUsed: number;
}

export default function UserManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<EnhancedUser | null>(null);
  const [viewingUser, setViewingUser] = useState<EnhancedUser | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<EnhancedUser | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all users with subscription info
  const { data: users = [], isLoading } = useQuery<EnhancedUser[]>({
    queryKey: ["/api/users"],
  });

  // Fetch user activity stats
  const { data: userActivity } = useQuery<UserActivity>({
    queryKey: ["/api/users", viewingUser?.id, "activity"],
    enabled: !!viewingUser?.id,
  });

  // Add user mutation
  const addUserMutation = useMutation({
    mutationFn: async (userData: { username: string; email?: string; role: string }) => {
      return apiRequest("POST", "/api/users", userData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setIsAddUserOpen(false);
      toast({
        title: "User created",
        description: "New user has been added successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create user. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ id, ...userData }: { id: string; username?: string; email?: string; role?: string; subscriptionPlan?: string }) => {
      return apiRequest("PATCH", `/api/users/${id}`, userData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setEditingUser(null);
      toast({
        title: "User updated",
        description: "User information has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Reset password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async ({ id, newPassword }: { id: string; newPassword: string }) => {
      return apiRequest("POST", `/api/users/${id}/reset-password`, { newPassword });
    },
    onSuccess: () => {
      setResetPasswordUser(null);
      toast({
        title: "Password reset",
        description: "User password has been reset successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reset password. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update user status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      return apiRequest("PATCH", `/api/users/${id}/status`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "User status updated",
        description: "User status has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user status. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "User deleted",
        description: "User has been removed successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete user. Please try again.",
        variant: "destructive",
      });
    },
  });

  const filteredUsers = users.filter((user: EnhancedUser) => {
    const matchesSearch = user.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && user.isActive) ||
                         (statusFilter === "inactive" && !user.isActive);
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    
    return matchesSearch && matchesStatus && matchesRole;
  });

  const getRoleIcon = (role: string) => {
    return role === 'admin' ? <Shield size={16} className="text-orange-500" /> : <UserIcon size={16} className="text-blue-500" />;
  };

  const getRoleBadge = (role: string) => {
    return role === 'admin' ? (
      <Badge variant="destructive" className="bg-orange-500">Admin</Badge>
    ) : (
      <Badge variant="secondary">User</Badge>
    );
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <Badge variant="default" className="bg-green-500">
        <UserCheck size={12} className="mr-1" />
        Active
      </Badge>
    ) : (
      <Badge variant="destructive">
        <UserX size={12} className="mr-1" />
        Inactive
      </Badge>
    );
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">User Management</h1>
          <p className="text-muted-foreground mt-1">Manage SaaS users and their permissions</p>
        </div>
        <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
          <DialogTrigger asChild>
            <Button className="btn-primary" data-testid="button-add-user">
              <UserPlus size={18} className="mr-2" />
              Add User
            </Button>
          </DialogTrigger>
          <AddUserDialog 
            onSubmit={(data) => addUserMutation.mutate(data)}
            isLoading={addUserMutation.isPending}
          />
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                <p className="text-3xl font-bold text-foreground mt-1" data-testid="stat-total-users">
                  {users.length}
                </p>
              </div>
              <Users className="text-primary" size={24} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Admin Users</p>
                <p className="text-3xl font-bold text-foreground mt-1" data-testid="stat-admin-users">
                  {users.filter((user: EnhancedUser) => user.role === 'admin').length}
                </p>
              </div>
              <Shield className="text-orange-500" size={24} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                <p className="text-3xl font-bold text-foreground mt-1" data-testid="stat-active-users">
                  {users.filter((user: EnhancedUser) => user.isActive).length}
                </p>
              </div>
              <UserCheck className="text-green-500" size={24} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Credits</p>
                <p className="text-3xl font-bold text-foreground mt-1" data-testid="stat-total-credits">
                  {users.reduce((sum, user) => sum + (user.role === 'admin' ? 0 : (user.creditBalance || 0)), 0)} + Unlimited (Admin)
                </p>
              </div>
              <CreditCard className="text-blue-500" size={24} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Search users by username or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-users"
              />
            </div>
            <div className="flex space-x-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-40" data-testid="select-role-filter">
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Users ({filteredUsers.length})</CardTitle>
          <CardDescription>Manage user accounts, permissions, and subscription plans</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Loading users...</div>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No users found</h3>
              <p className="text-muted-foreground">
                {searchQuery ? "Try adjusting your search query." : "Get started by adding your first user."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredUsers.map((user: EnhancedUser) => (
                <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      {getRoleIcon(user.role || 'user')}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="font-medium">{user.username}</h3>
                        {getRoleBadge(user.role || 'user')}
                        {getStatusBadge(user.isActive ?? true)}
                      </div>
                      {user.email && (
                        <p className="text-sm text-muted-foreground mb-1">{user.email}</p>
                      )}
                      <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                        <span>ID: {user.id.slice(0, 8)}...</span>
                        <span className="flex items-center">
                          <CreditCard size={12} className="mr-1" />
                          {user.role === 'admin' ? 'Unlimited' : (user.creditBalance || 0)} credits
                        </span>
                        {user.subscriptionPlan && typeof user.subscriptionPlan === 'object' && (
                          <span className="flex items-center">
                            <DollarSign size={12} className="mr-1" />
                            {user.subscriptionPlan.displayName}
                          </span>
                        )}
                        <span className="flex items-center">
                          <Calendar size={12} className="mr-1" />
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" data-testid={`button-user-actions-${user.id}`}>
                        <MoreHorizontal size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setViewingUser(user)}>
                        <Eye size={16} className="mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setEditingUser(user)}>
                        <Edit size={16} className="mr-2" />
                        Edit User
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setResetPasswordUser(user)}>
                        <Key size={16} className="mr-2" />
                        Reset Password
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => updateStatusMutation.mutate({ id: user.id, isActive: !user.isActive })}
                      >
                        {user.isActive ? (
                          <>
                            <UserX size={16} className="mr-2" />
                            Deactivate User
                          </>
                        ) : (
                          <>
                            <UserCheck size={16} className="mr-2" />
                            Activate User
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => {
                          if (window.confirm("Are you sure you want to delete this user?")) {
                            deleteUserMutation.mutate(user.id);
                          }
                        }}
                        className="text-destructive"
                      >
                        <Trash2 size={16} className="mr-2" />
                        Delete User
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* User Details Dialog */}
      {viewingUser && (
        <Dialog open={!!viewingUser} onOpenChange={() => setViewingUser(null)}>
          <UserDetailsDialog 
            user={viewingUser} 
            activity={userActivity}
          />
        </Dialog>
      )}

      {/* Edit User Dialog */}
      {editingUser && (
        <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
          <EditUserDialog 
            user={editingUser}
            onSubmit={(data) => updateUserMutation.mutate({ id: editingUser.id, ...data })}
            isLoading={updateUserMutation.isPending}
          />
        </Dialog>
      )}

      {/* Reset Password Dialog */}
      {resetPasswordUser && (
        <Dialog open={!!resetPasswordUser} onOpenChange={() => setResetPasswordUser(null)}>
          <ResetPasswordDialog 
            user={resetPasswordUser}
            onSubmit={(newPassword) => resetPasswordMutation.mutate({ id: resetPasswordUser.id, newPassword })}
            isLoading={resetPasswordMutation.isPending}
          />
        </Dialog>
      )}
    </div>
  );
}

// Add User Dialog Component
function AddUserDialog({ onSubmit, isLoading }: { onSubmit: (data: any) => void; isLoading: boolean }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ username, email: email || undefined, role });
    setUsername("");
    setEmail("");
    setRole("user");
  };

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add New User</DialogTitle>
        <DialogDescription>Create a new user account for the platform.</DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="username">Username *</Label>
          <Input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter username"
            required
            data-testid="input-username"
          />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email (optional)"
            data-testid="input-email"
          />
        </div>
        <div>
          <Label htmlFor="role">Role</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger data-testid="select-role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="user">User</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex justify-end space-x-2">
          <Button type="submit" disabled={isLoading} data-testid="button-create-user">
            {isLoading ? "Creating..." : "Create User"}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}

// Edit User Dialog Component
function EditUserDialog({ user, onSubmit, isLoading }: { user: EnhancedUser; onSubmit: (data: any) => void; isLoading: boolean }) {
  const [username, setUsername] = useState(user.username || "");
  const [email, setEmail] = useState(user.email || "");
  const [role, setRole] = useState(user.role || "user");
  const [subscriptionPlan, setSubscriptionPlan] = useState(typeof user.subscriptionPlan === 'object' ? user.subscriptionPlan?.name || "" : user.subscriptionPlan || "");

  // Fetch subscription plans for selection
  const { data: plans = [] } = useQuery<any[]>({
    queryKey: ["/api/subscription-plans"],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ 
      username, 
      email: email || undefined, 
      role,
      subscriptionPlan: subscriptionPlan === "none" ? undefined : subscriptionPlan || undefined
    });
  };

  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Edit User</DialogTitle>
        <DialogDescription>Update user information and permissions.</DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="edit-username">Username *</Label>
            <Input
              id="edit-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
              data-testid="input-edit-username"
            />
          </div>
          <div>
            <Label htmlFor="edit-email">Email</Label>
            <Input
              id="edit-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email"
              data-testid="input-edit-email"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="edit-role">Role</Label>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger data-testid="select-edit-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="edit-subscription">Subscription Plan</Label>
            <Select value={subscriptionPlan} onValueChange={setSubscriptionPlan}>
              <SelectTrigger data-testid="select-edit-subscription">
                <SelectValue placeholder="Select plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Plan</SelectItem>
                {plans.map((plan) => (
                  <SelectItem key={plan.id} value={plan.name}>
                    {plan.displayName} - ${plan.price}/mo
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end space-x-2">
          <Button type="submit" disabled={isLoading} data-testid="button-update-user">
            {isLoading ? "Updating..." : "Update User"}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}

// User Details Dialog Component
function UserDetailsDialog({ user, activity }: { user: EnhancedUser; activity?: UserActivity }) {
  return (
    <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          {getRoleIcon(user.role || 'user')}
          {user.username}
        </DialogTitle>
        <DialogDescription>Detailed user information and activity statistics</DialogDescription>
      </DialogHeader>
      
      <div className="space-y-6">
        {/* Basic Information */}
        <div>
          <h3 className="text-lg font-semibold mb-3">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>User ID</Label>
              <p className="text-sm">{user.id}</p>
            </div>
            <div className="space-y-2">
              <Label>Username</Label>
              <p className="text-sm">{user.username}</p>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <p className="text-sm">{user.email || 'Not provided'}</p>
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <div className="flex items-center space-x-2">
                {getRoleIcon(user.role || 'user')}
                <span className="text-sm">{user.role || 'user'}</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <div>{getStatusBadge(user.isActive ?? true)}</div>
            </div>
            <div className="space-y-2">
              <Label>Created</Label>
              <p className="text-sm">
                {user.createdAt ? new Date(user.createdAt).toLocaleString() : 'Unknown'}
              </p>
            </div>
          </div>
        </div>

        {/* Subscription Information */}
        <div>
          <h3 className="text-lg font-semibold mb-3">Subscription & Credits</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <CreditCard className="text-blue-500" size={20} />
                  <div>
                    <p className="text-sm text-muted-foreground">Credit Balance</p>
                    <p className="text-2xl font-bold">{user.creditBalance || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <DollarSign className="text-green-500" size={20} />
                  <div>
                    <p className="text-sm text-muted-foreground">Subscription Plan</p>
                    <p className="font-medium">
                      {user.subscriptionPlan && typeof user.subscriptionPlan === 'object' ? user.subscriptionPlan.displayName : typeof user.subscriptionPlan === 'string' ? user.subscriptionPlan : 'No Plan'}
                    </p>
                    {user.subscriptionPlan && typeof user.subscriptionPlan === 'object' && (
                      <p className="text-sm text-muted-foreground">
                        ${user.subscriptionPlan.price}/mo - {user.role === 'admin' ? 'Unlimited' : user.subscriptionPlan.creditsPerMonth} credits
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Activity Statistics */}
        {activity && (
          <div>
            <h3 className="text-lg font-semibold mb-3">Activity Statistics</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Calendar className="text-purple-500" size={20} />
                    <div>
                      <p className="text-sm text-muted-foreground">Last Login</p>
                      <p className="font-medium">
                        {activity.lastLogin ? new Date(activity.lastLogin).toLocaleDateString() : 'Never'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Activity className="text-green-500" size={20} />
                    <div>
                      <p className="text-sm text-muted-foreground">Total Logins</p>
                      <p className="text-2xl font-bold">{activity.totalLogins}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <CreditCard className="text-red-500" size={20} />
                    <div>
                      <p className="text-sm text-muted-foreground">Credits Used</p>
                      <p className="text-2xl font-bold">{activity.creditsUsed}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </DialogContent>
  );
}

// Reset Password Dialog Component
function ResetPasswordDialog({ user, onSubmit, isLoading }: { 
  user: EnhancedUser; 
  onSubmit: (password: string) => void; 
  isLoading: boolean 
}) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      alert("Password must be at least 6 characters long");
      return;
    }
    onSubmit(newPassword);
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Reset Password</DialogTitle>
        <DialogDescription>
          Reset password for user: <strong>{user.username}</strong>
        </DialogDescription>
      </DialogHeader>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="new-password">New Password</Label>
          <Input
            id="new-password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
            required
            minLength={6}
            data-testid="input-new-password"
          />
        </div>
        
        <div>
          <Label htmlFor="confirm-password">Confirm Password</Label>
          <Input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            required
            minLength={6}
            data-testid="input-confirm-password"
          />
        </div>
        
        <div className="flex justify-end space-x-2">
          <Button type="submit" disabled={isLoading} data-testid="button-reset-password">
            {isLoading ? "Resetting..." : "Reset Password"}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}

function getRoleIcon(role: string) {
  return role === 'admin' ? <Shield size={16} className="text-orange-500" /> : <UserIcon size={16} className="text-blue-500" />;
}

function getRoleBadge(role: string) {
  return role === 'admin' ? (
    <Badge variant="destructive" className="bg-orange-500">Admin</Badge>
  ) : (
    <Badge variant="secondary">User</Badge>
  );
}

function getStatusBadge(isActive: boolean) {
  return isActive ? (
    <Badge variant="default" className="bg-green-500">
      <UserCheck size={12} className="mr-1" />
      Active
    </Badge>
  ) : (
    <Badge variant="destructive">
      <UserX size={12} className="mr-1" />
      Inactive
    </Badge>
  );
}