import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowRight, Search, Users, Building, Target, BarChart3, Zap, Shield, Globe } from "lucide-react";

interface LandingPageProps {
  onGetStarted: () => void;
}

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  const features = [
    {
      icon: Search,
      title: "Smart Lead Discovery",
      description: "Find and discover new leads using advanced crawling technology powered by Pubrio and Hunter.io"
    },
    {
      icon: Target,
      title: "Email Intelligence",
      description: "Discover verified email addresses with confidence scores and domain fallback capabilities"
    },
    {
      icon: Users,
      title: "Contact Management",
      description: "Organize and manage your discovered contacts with company grouping and status tracking"
    },
    {
      icon: Building,
      title: "Company Insights",
      description: "Build comprehensive company profiles with website analysis and contact discovery"
    },
    {
      icon: BarChart3,
      title: "Analytics & Reporting",
      description: "Track your lead generation performance and contact discovery success rates"
    },
    {
      icon: Zap,
      title: "Automated Workflows",
      description: "Streamline your lead generation process with intelligent automation and bulk operations"
    }
  ];

  const pricingPlans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      description: "Perfect for getting started with lead discovery",
      features: [
        "Up to 100 contacts per month",
        "Basic lead discovery",
        "Email search (10/month)",
        "Company management",
        "Standard support"
      ],
      cta: "Get Started Free",
      popular: false
    },
    {
      name: "Professional",
      price: "$29",
      period: "per month",
      description: "For growing businesses and sales teams",
      features: [
        "Up to 2,500 contacts per month",
        "Advanced lead discovery",
        "Unlimited email search",
        "Email verification",
        "Bulk operations",
        "Analytics dashboard",
        "Priority support"
      ],
      cta: "Start Free Trial",
      popular: true
    },
    {
      name: "Enterprise",
      price: "$99",
      period: "per month",
      description: "For large teams and advanced requirements",
      features: [
        "Unlimited contacts",
        "White-label solution",
        "API access",
        "Custom integrations",
        "Advanced analytics",
        "Dedicated account manager",
        "24/7 premium support"
      ],
      cta: "Contact Sales",
      popular: false
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-primary/5">
      {/* Navigation */}
      <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Search className="text-primary-foreground" size={16} />
              </div>
              <div>
                <span className="font-bold text-lg">Atomleads</span>
                <span className="text-xs text-muted-foreground ml-2">B2B Lead Discovery Platform</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" data-testid="nav-features">
                Features
              </Button>
              <Button variant="ghost" size="sm" data-testid="nav-pricing">
                Pricing
              </Button>
              <Button onClick={onGetStarted} size="sm" data-testid="nav-login">
                Sign In
              </Button>
              <Button onClick={onGetStarted} className="btn-primary" size="sm" data-testid="nav-signup">
                Get Started Free
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="max-w-4xl mx-auto">
            <Badge variant="secondary" className="mb-6" data-testid="hero-badge">
              <Zap className="w-3 h-3 mr-1" />
              Now with Hunter.io Integration
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6" data-testid="hero-title">
              Discover <span className="text-primary">B2B Leads</span> with
              <br />
              Intelligent Automation
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto" data-testid="hero-description">
              Transform your lead generation with our powerful platform that combines website crawling, 
              email discovery, and contact management to fuel your sales pipeline.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
              <Button 
                onClick={onGetStarted} 
                size="lg" 
                className="btn-primary text-lg px-8 py-3"
                data-testid="hero-cta-primary"
              >
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button variant="outline" size="lg" className="text-lg px-8 py-3" data-testid="hero-cta-secondary">
                Watch Demo
              </Button>
            </div>
            <div className="flex items-center justify-center space-x-8 text-sm text-muted-foreground">
              <div className="flex items-center">
                <Check className="h-4 w-4 text-green-500 mr-2" />
                No credit card required
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 text-green-500 mr-2" />
                14-day free trial
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 text-green-500 mr-2" />
                Cancel anytime
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/20" id="features">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4" data-testid="features-title">
              Everything you need to scale your B2B outreach
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="features-description">
              From lead discovery to email verification, our platform provides all the tools you need to build and manage your sales pipeline effectively.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="border-2 hover:border-primary/20 transition-colors" data-testid={`feature-card-${index}`}>
                <CardHeader>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8" id="pricing">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4" data-testid="pricing-title">
              Choose the plan that fits your needs
            </h2>
            <p className="text-xl text-muted-foreground" data-testid="pricing-description">
              Start free and scale as your business grows
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {pricingPlans.map((plan, index) => (
              <Card 
                key={index} 
                className={`relative ${plan.popular ? 'border-primary border-2 shadow-lg scale-105' : 'border-border'}`}
                data-testid={`pricing-card-${plan.name.toLowerCase()}`}
              >
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary">
                    Most Popular
                  </Badge>
                )}
                <CardHeader className="text-center pb-8">
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <div className="flex items-baseline justify-center">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground ml-1">/{plan.period}</span>
                  </div>
                  <CardDescription className="text-base">{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <ul className="space-y-3">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start">
                        <Check className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button 
                    onClick={onGetStarted}
                    className={`w-full ${plan.popular ? 'btn-primary' : ''}`}
                    variant={plan.popular ? "default" : "outline"}
                    data-testid={`pricing-cta-${plan.name.toLowerCase()}`}
                  >
                    {plan.cta}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4" data-testid="trust-title">
              Trusted by sales teams worldwide
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="space-y-2" data-testid="trust-stat-1">
              <div className="flex items-center justify-center">
                <Shield className="h-8 w-8 text-primary mr-2" />
                <span className="text-3xl font-bold">99.9%</span>
              </div>
              <p className="text-muted-foreground">Data Accuracy</p>
            </div>
            <div className="space-y-2" data-testid="trust-stat-2">
              <div className="flex items-center justify-center">
                <Globe className="h-8 w-8 text-primary mr-2" />
                <span className="text-3xl font-bold">50M+</span>
              </div>
              <p className="text-muted-foreground">Verified Contacts</p>
            </div>
            <div className="space-y-2" data-testid="trust-stat-3">
              <div className="flex items-center justify-center">
                <Users className="h-8 w-8 text-primary mr-2" />
                <span className="text-3xl font-bold">10K+</span>
              </div>
              <p className="text-muted-foreground">Happy Customers</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-6" data-testid="cta-title">
            Ready to supercharge your lead generation?
          </h2>
          <p className="text-xl text-muted-foreground mb-8" data-testid="cta-description">
            Join thousands of sales professionals who trust Atomleads to fuel their pipeline.
          </p>
          <Button 
            onClick={onGetStarted} 
            size="lg" 
            className="btn-primary text-lg px-8 py-3"
            data-testid="cta-button"
          >
            Start Your Free Trial Today
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/20 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Search className="text-primary-foreground" size={16} />
              </div>
              <div>
                <span className="font-bold text-lg">Atomleads</span>
                <span className="text-xs text-muted-foreground ml-2">B2B Lead Discovery Platform</span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2024 Atomleads. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}