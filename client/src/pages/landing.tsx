import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowRight, Search, Users, Building, Target, BarChart3, Zap, Shield, Globe, Brain, Sparkles, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import SEO from "@/components/SEO";

interface LandingPageProps {
  onGetStarted: () => void;
  onGoHome?: () => void;
}

export default function LandingPage({ onGetStarted, onGoHome }: LandingPageProps) {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "EasyLeadFlow",
      "description": "AI-powered B2B lead generation and email discovery platform helping sales teams generate qualified leads efficiently",
      "url": "https://easyleadflow.net",
      "logo": "https://easyleadflow.net/logo.png",
      "foundingDate": "2024",
      "email": "contact@easyleadflow.com",
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "US"
      },
      "sameAs": [
        "https://www.linkedin.com/company/easyleadflow",
        "https://twitter.com/easyleadflow"
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "EasyLeadFlow",
      "url": "https://easyleadflow.net",
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": "https://easyleadflow.net/search?q={search_term_string}"
        },
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": "EasyLeadFlow",
      "description": "AI-powered B2B lead generation and email discovery platform",
      "url": "https://easyleadflow.net",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      },
      "author": {
        "@type": "Organization",
        "name": "EasyLeadFlow"
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": "4.8",
        "reviewCount": "150"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "How accurate is EasyLeadFlow's email discovery?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "EasyLeadFlow provides 99.7% email accuracy through multi-source verification and AI-powered validation, ensuring you get valid, deliverable email addresses."
          }
        },
        {
          "@type": "Question",
          "name": "How does AI-powered lead discovery work?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Our AI algorithms analyze millions of data points including company information, job titles, and industry patterns to identify and prioritize your ideal prospects automatically."
          }
        },
        {
          "@type": "Question",
          "name": "Can I try EasyLeadFlow for free?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes! We offer a free plan with 50 email discovery credits per month. No credit card required to get started."
          }
        },
        {
          "@type": "Question",
          "name": "What integrations does EasyLeadFlow support?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "EasyLeadFlow integrates with popular CRMs including Odoo, and offers API access for custom integrations. We support CSV import/export for data portability."
          }
        },
        {
          "@type": "Question",
          "name": "Is my data secure with EasyLeadFlow?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Absolutely. We use bank-level encryption, are SOC 2 Type II compliant, and follow GDPR and CCPA guidelines to protect your business data."
          }
        }
      ]
    }
  ];

  const scrollToPricing = () => {
    const pricingSection = document.getElementById('pricing');
    if (pricingSection) {
      pricingSection.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }
  };

  const scrollToFeatures = () => {
    const featuresSection = document.getElementById('features');
    if (featuresSection) {
      featuresSection.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }
  };

  const features = [
    {
      icon: Brain,
      title: "AI-Powered Lead Discovery",
      description: "Revolutionary AI algorithms analyze millions of data points to identify your perfect prospects automatically"
    },
    {
      icon: Target,
      title: "Precision Email Intelligence",
      description: "99.7% accurate email discovery with AI verification. Find decision-makers' emails in seconds, not hours"
    },
    {
      icon: Sparkles,
      title: "Smart Contact Enrichment",
      description: "AI automatically enriches profiles with job titles, company data, and buying signals for targeted outreach"
    },
    {
      icon: TrendingUp,
      title: "Predictive Lead Scoring",
      description: "Machine learning identifies high-converting prospects and prioritizes your outreach for maximum ROI"
    },
    {
      icon: Zap,
      title: "Automated AI Workflows",
      description: "Set-and-forget automation that discovers, verifies, and organizes leads 24/7 while you focus on closing deals"
    },
    {
      icon: BarChart3,
      title: "Real-Time Intelligence",
      description: "Live data insights and performance analytics powered by AI to optimize your lead generation strategy"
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
      cta: "Get Started",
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
    <>
      <SEO
        title="EasyLeadFlow - AI-Powered B2B Lead Generation & Email Discovery Platform"
        description="Generate 10x more qualified B2B leads with our AI-powered platform. Discover emails, enrich contacts, and automate lead generation. 99.7% email accuracy. Free trial available."
        keywords="B2B lead generation, email discovery, AI prospecting, contact enrichment, sales leads, email finder, CRM, sales automation, lead discovery platform"
        canonical="/"
        structuredData={structuredData}
      />
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-primary/5">
      {/* Navigation */}
      <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50" role="navigation" aria-label="Main navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2 sm:space-x-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => window.location.href = '/'} data-testid="landing-logo-home-link">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Search className="text-primary-foreground" size={16} />
              </div>
              <div>
                <span className="font-bold text-lg">EasyLeadFlow</span>
                <span className="text-xs text-muted-foreground ml-2 hidden sm:inline">B2B Lead Discovery Platform</span>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <Link href="/features">
                <Button variant="ghost" size="sm" className="hidden md:inline-flex" data-testid="nav-features">
                  Features
                </Button>
              </Link>
              <Link href="/pricing">
                <Button variant="ghost" size="sm" className="hidden md:inline-flex" data-testid="nav-pricing">
                  Pricing
                </Button>
              </Link>
              <Link href="/about">
                <Button variant="ghost" size="sm" className="hidden md:inline-flex" data-testid="nav-about">
                  About
                </Button>
              </Link>
              <Button onClick={onGetStarted} size="sm" className="hidden sm:inline-flex" data-testid="nav-login">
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
      <main>
        <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 lg:px-8" role="banner">
        <div className="max-w-7xl mx-auto text-center">
          <div className="max-w-4xl mx-auto">
            <Badge variant="secondary" className="mb-6" data-testid="hero-badge">
              <Brain className="w-3 h-3 mr-1" />
              #1 AI-Powered Lead Generation Platform
            </Badge>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6" data-testid="hero-title">
              Generate <span className="text-primary">10x More Leads</span> with
              <br className="hidden sm:block" />
              AI That Never Sleeps
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-3xl mx-auto" data-testid="hero-description">
              Stop wasting time on manual prospecting. Our AI finds, verifies, and delivers your ideal B2B prospects 
              automatically - giving you 500% more qualified leads in half the time.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8 sm:mb-12">
              <Button 
                onClick={onGetStarted} 
                size="lg" 
                className="btn-primary text-lg px-8 py-3"
                data-testid="hero-cta-primary"
              >
                Get Started
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button variant="outline" size="lg" className="text-lg px-8 py-3" data-testid="hero-cta-secondary">
                Watch Demo
              </Button>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-2 sm:space-y-0 sm:space-x-8 text-sm text-muted-foreground">
              <div className="flex items-center">
                <Check className="h-4 w-4 text-green-500 mr-2" />
                No credit card required
              </div>
              <div className="flex items-center">
                <Check className="h-4 w-4 text-green-500 mr-2" />
                Start immediately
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
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-muted/20" id="features" role="region" aria-labelledby="features-heading">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 id="features-heading" className="text-3xl sm:text-4xl font-bold mb-4" data-testid="features-title">
              Why Top Sales Teams Choose EasyLeadFlow AI
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="features-description">
              Our revolutionary AI technology doesn't just find leads - it finds the RIGHT leads. 
              <span className="font-semibold text-foreground"> Stop competing on price and start dominating your market.</span>
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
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
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8" id="pricing" role="region" aria-labelledby="pricing-heading">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 id="pricing-heading" className="text-3xl sm:text-4xl font-bold mb-4" data-testid="pricing-title">
              Choose the plan that fits your needs
            </h2>
            <p className="text-xl text-muted-foreground" data-testid="pricing-description">
              Start free and scale as your business grows
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 max-w-5xl mx-auto">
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
              The Numbers Don't Lie
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              While your competitors struggle with outdated methods, <span className="font-semibold text-foreground">our AI is generating results.</span>
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="space-y-2" data-testid="trust-stat-1">
              <div className="flex items-center justify-center">
                <TrendingUp className="h-8 w-8 text-primary mr-2" />
                <span className="text-3xl font-bold">500%</span>
              </div>
              <p className="text-muted-foreground">Average Lead Increase</p>
            </div>
            <div className="space-y-2" data-testid="trust-stat-2">
              <div className="flex items-center justify-center">
                <Zap className="h-8 w-8 text-primary mr-2" />
                <span className="text-3xl font-bold">10x</span>
              </div>
              <p className="text-muted-foreground">Faster Than Manual</p>
            </div>
            <div className="space-y-2" data-testid="trust-stat-3">
              <div className="flex items-center justify-center">
                <Brain className="h-8 w-8 text-primary mr-2" />
                <span className="text-3xl font-bold">97%</span>
              </div>
              <p className="text-muted-foreground">AI Accuracy Rate</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-6" data-testid="cta-title">
            Don't Let Your Competition Get Ahead
          </h2>
          <p className="text-xl text-muted-foreground mb-8" data-testid="cta-description">
            Every day you wait is another day your competitors are using AI to steal your prospects. 
            <span className="font-semibold text-foreground">Get started now</span> and see why industry leaders choose EasyLeadFlow.
          </p>
          <Button 
            onClick={onGetStarted} 
            size="lg" 
            className="btn-primary text-lg px-8 py-3"
            data-testid="cta-button"
          >
            Get Started Today
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/20 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Search className="text-primary-foreground" size={16} />
              </div>
              <div>
                <span className="font-bold text-lg">EasyLeadFlow</span>
                <span className="text-xs text-muted-foreground ml-2">B2B Lead Discovery Platform</span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2024 EasyLeadFlow. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
    </>
  );
}