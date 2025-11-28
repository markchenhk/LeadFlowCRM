import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { loginSchema, registerSchema, type LoginData, type RegisterData } from "../../../shared/schema";
import { Search, UserPlus, LogIn, Mail, Eye, EyeOff } from "lucide-react";
import SEO from "@/components/SEO";

interface AuthPageProps {
  onLogin: () => void;
}

export default function AuthPage({ onLogin }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    mode: "onSubmit", // Only validate on submit, not on change/blur
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const registerForm = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
    mode: "onSubmit", // Only validate on submit, not on change/blur
    defaultValues: {
      username: "",
      password: "",
      role: "user",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginData) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        credentials: "include", // Include cookies for session auth
      });

      if (!response.ok) {
        try {
          const error = await response.json();
          throw new Error(error.message || "Login failed");
        } catch (e) {
          throw new Error(`Login failed with status ${response.status}`);
        }
      }

      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Welcome back!",
        description: "You have been logged in successfully.",
      });
      // Invalidate auth query to refresh authentication state
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      onLogin(); // Call onLogin to hide auth form
    },
    onError: (error: any) => {
      toast({
        title: "Login failed",
        description: error.message || "Invalid username or password",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        try {
          const error = await response.json();
          throw new Error(error.message || "Registration failed");
        } catch (e) {
          throw new Error(`Registration failed with status ${response.status}`);
        }
      }

      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Account created!",
        description: "Your account has been created. Please log in.",
      });
      setIsLogin(true);
      registerForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Registration failed",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
    },
  });

  const onLoginSubmit = (data: LoginData) => {
    loginMutation.mutate(data);
  };

  const onRegisterSubmit = (data: RegisterData) => {
    registerMutation.mutate(data);
  };

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": isLogin ? "Sign In - EasyLeadFlow" : "Create Account - EasyLeadFlow",
    "description": isLogin 
      ? "Sign in to EasyLeadFlow to access your B2B lead generation dashboard and discover new business opportunities."
      : "Create your free EasyLeadFlow account to start generating B2B leads with AI-powered email discovery.",
    "url": "https://easyleadflow.net/auth",
    "isPartOf": {
      "@type": "WebSite",
      "name": "EasyLeadFlow",
      "url": "https://easyleadflow.net"
    }
  };

  return (
    <>
      <SEO
        title={isLogin ? "Sign In - EasyLeadFlow B2B Lead Generation" : "Create Account - EasyLeadFlow"}
        description={isLogin 
          ? "Sign in to EasyLeadFlow to access your B2B lead generation dashboard. Discover emails, manage contacts, and grow your pipeline."
          : "Create your free EasyLeadFlow account. Start generating qualified B2B leads with AI-powered email discovery."
        }
        keywords="login, sign in, create account, B2B leads, email discovery, sales platform"
        canonical="/auth"
        structuredData={structuredData}
      />
    <div className="min-h-screen bg-gradient-to-br from-background via-accent/20 to-primary/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
              <Search className="text-primary-foreground" size={24} />
            </div>
            <div className="text-left">
              <h1 className="text-2xl font-bold text-foreground">EasyLeadFlow</h1>
              <p className="text-sm text-muted-foreground">B2B Lead Discovery Platform</p>
            </div>
          </div>
          <h2 className="text-2xl font-bold">
            {isLogin ? "Welcome back" : "Create your account"}
          </h2>
          <p className="text-muted-foreground">
            {isLogin 
              ? "Sign in to access your lead discovery dashboard" 
              : "Join EasyLeadFlow to start discovering leads"
            }
          </p>
        </div>

        {/* Auth Form */}
        <Card className="dashboard-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
              {isLogin ? "Sign In" : "Sign Up"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <>
              {/* Google Sign In */}
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => window.location.href = '/api/auth/google'}
                data-testid="button-google-signin"
              >
                <Mail className="mr-2 h-4 w-4" />
                Continue with Google
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or continue with email</span>
                </div>
              </div>
            </>

            {isLogin ? (
              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                  <FormField
                    control={loginForm.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            className="form-input"
                            placeholder="Enter your username"
                            data-testid="input-username"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={loginForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input 
                              {...field} 
                              type={showLoginPassword ? "text" : "password"} 
                              className="form-input pr-10"
                              placeholder="Enter your password"
                              data-testid="input-password"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowLoginPassword(!showLoginPassword)}
                              data-testid="button-toggle-login-password"
                            >
                              {showLoginPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full btn-primary" 
                    disabled={loginMutation.isPending}
                    data-testid="button-login"
                  >
                    {loginMutation.isPending ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              </Form>
            ) : (
              <Form {...registerForm}>
                <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                  <FormField
                    control={registerForm.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            className="form-input"
                            placeholder="Choose a username"
                            data-testid="input-register-username"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={registerForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input 
                              {...field} 
                              type={showRegisterPassword ? "text" : "password"} 
                              className="form-input pr-10"
                              placeholder="Create a password"
                              data-testid="input-register-password"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                              data-testid="button-toggle-register-password"
                            >
                              {showRegisterPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full btn-primary" 
                    disabled={registerMutation.isPending}
                    data-testid="button-register"
                  >
                    {registerMutation.isPending ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              </Form>
            )}

            {/* Toggle between login and register */}
            <div className="text-center pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground">
                {isLogin ? "Don't have an account?" : "Already have an account?"}
              </p>
              <Button
                variant="ghost"
                onClick={() => setIsLogin(!isLogin)}
                className="mt-1"
                data-testid="button-toggle-auth"
              >
                {isLogin ? "Create account" : "Sign in"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>© 2024 EasyLeadFlow. All rights reserved.</p>
        </div>
      </div>
    </div>
    </>
  );
}