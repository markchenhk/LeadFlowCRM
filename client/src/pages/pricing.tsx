import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Search } from "lucide-react";
import { Link } from "wouter";
import SEO from "@/components/SEO";

export default function PricingPage() {
  const pricingPlans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      credits: "50 credits/month",
      description: "Perfect for getting started with lead discovery",
      features: [
        "50 email discovery credits per month",
        "Basic lead discovery tools",
        "Company management",
        "Contact organization",
        "Standard support",
        "Email verification"
      ],
      cta: "Get Started Free",
      popular: false
    },
    {
      name: "Starter",
      price: "$49",
      period: "per month",
      credits: "500 credits/month",
      description: "For individual sales professionals",
      features: [
        "500 email discovery credits per month",
        "Advanced lead discovery",
        "Unlimited company management",
        "Email verification & enrichment",
        "Bulk operations support",
        "Basic analytics dashboard",
        "Priority email support"
      ],
      cta: "Start Free Trial",
      popular: false
    },
    {
      name: "Professional",
      price: "$149",
      period: "per month",
      credits: "2,000 credits/month",
      description: "For growing businesses and sales teams",
      features: [
        "2,000 email discovery credits per month",
        "AI-powered lead scoring",
        "Advanced contact enrichment",
        "CSV bulk import & export",
        "Team collaboration tools",
        "Advanced analytics & reporting",
        "API access",
        "Priority support with live chat"
      ],
      cta: "Start Free Trial",
      popular: true
    },
    {
      name: "Enterprise",
      price: "$499",
      period: "per month",
      credits: "10,000 credits/month",
      description: "For large teams and advanced requirements",
      features: [
        "10,000+ email discovery credits per month",
        "Custom credit packages available",
        "White-label solution",
        "Custom API integrations",
        "Dedicated account manager",
        "Advanced security & compliance",
        "Custom analytics & reporting",
        "24/7 premium support",
        "Onboarding & training"
      ],
      cta: "Contact Sales",
      popular: false
    }
  ];

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": "Pricing - EasyLeadFlow",
      "description": "Transparent pricing for EasyLeadFlow's B2B lead generation platform. Plans starting from free with flexible credit-based system.",
      "url": "https://easyleadflow.net/pricing",
      "mainEntity": {
        "@type": "ItemList",
        "numberOfItems": 4,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Free Plan",
            "url": "https://easyleadflow.net/pricing#free"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Starter Plan",
            "url": "https://easyleadflow.net/pricing#starter"
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": "Professional Plan",
            "url": "https://easyleadflow.net/pricing#professional"
          },
          {
            "@type": "ListItem",
            "position": 4,
            "name": "Enterprise Plan",
            "url": "https://easyleadflow.net/pricing#enterprise"
          }
        ]
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://easyleadflow.net/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Pricing",
          "item": "https://easyleadflow.net/pricing"
        }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": "EasyLeadFlow - Free Plan",
      "description": "Free B2B lead generation with 50 email discovery credits per month. Perfect for getting started.",
      "brand": {
        "@type": "Brand",
        "name": "EasyLeadFlow"
      },
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "priceValidUntil": "2026-12-31"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": "EasyLeadFlow - Starter Plan",
      "description": "500 email discovery credits per month with advanced lead discovery and bulk operations for individual sales professionals.",
      "brand": {
        "@type": "Brand",
        "name": "EasyLeadFlow"
      },
      "offers": {
        "@type": "Offer",
        "price": "49",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "priceValidUntil": "2026-12-31",
        "priceSpecification": {
          "@type": "UnitPriceSpecification",
          "price": "49",
          "priceCurrency": "USD",
          "billingDuration": "P1M"
        }
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": "EasyLeadFlow - Professional Plan",
      "description": "2,000 email discovery credits per month with AI-powered lead scoring, team collaboration, and API access for growing businesses.",
      "brand": {
        "@type": "Brand",
        "name": "EasyLeadFlow"
      },
      "offers": {
        "@type": "Offer",
        "price": "149",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "priceValidUntil": "2026-12-31",
        "priceSpecification": {
          "@type": "UnitPriceSpecification",
          "price": "149",
          "priceCurrency": "USD",
          "billingDuration": "P1M"
        }
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": "EasyLeadFlow - Enterprise Plan",
      "description": "10,000+ email discovery credits with white-label solution, dedicated account manager, and 24/7 premium support for large teams.",
      "brand": {
        "@type": "Brand",
        "name": "EasyLeadFlow"
      },
      "offers": {
        "@type": "Offer",
        "price": "499",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "priceValidUntil": "2026-12-31",
        "priceSpecification": {
          "@type": "UnitPriceSpecification",
          "price": "499",
          "priceCurrency": "USD",
          "billingDuration": "P1M"
        }
      }
    }
  ];

  return (
    <>
      <SEO
        title="Pricing Plans - Affordable B2B Lead Generation | EasyLeadFlow"
        description="Transparent pricing for AI-powered lead generation. Free plan with 50 credits/month. Paid plans from $49/month. Flexible credit system for email discovery and contact enrichment."
        keywords="lead generation pricing, email finder cost, B2B lead pricing, sales automation pricing, CRM pricing, email discovery cost, lead generation plans"
        canonical="/pricing"
        structuredData={structuredData}
      />
      
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-primary/5">
        {/* Navigation */}
        <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link href="/">
                <a className="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Search className="text-primary-foreground" size={16} />
                  </div>
                  <span className="text-xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                    EasyLeadFlow
                  </span>
                </a>
              </Link>
              <div className="hidden md:flex items-center space-x-8">
                <Link href="/features"><a className="text-foreground hover:text-primary transition-colors">Features</a></Link>
                <Link href="/pricing"><a className="text-foreground hover:text-primary transition-colors font-medium">Pricing</a></Link>
                <Link href="/about"><a className="text-foreground hover:text-primary transition-colors">About</a></Link>
                <Link href="/">
                  <Button variant="default" data-testid="nav-get-started">Get Started Free</Button>
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="py-20 px-4">
          <div className="max-w-7xl mx-auto text-center">
            <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent">
              Simple, Transparent Pricing
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
              Choose the perfect plan for your business. All plans include our core features with flexible credit allocation.
            </p>
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="py-16 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {pricingPlans.map((plan, index) => (
                <Card 
                  key={index} 
                  className={`relative ${plan.popular ? 'border-primary border-2 shadow-xl scale-105' : 'border-2'} hover:shadow-lg transition-all duration-300`}
                >
                  {plan.popular && (
                    <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary">
                      Most Popular
                    </Badge>
                  )}
                  <CardHeader>
                    <CardTitle className="text-2xl">{plan.name}</CardTitle>
                    <div className="mt-4">
                      <span className="text-4xl font-bold">{plan.price}</span>
                      <span className="text-muted-foreground">/{plan.period}</span>
                    </div>
                    <div className="mt-2">
                      <Badge variant="secondary" className="text-xs">
                        {plan.credits}
                      </Badge>
                    </div>
                    <CardDescription className="mt-4">{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3 mb-6">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                          <span className="text-sm">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href="/">
                      <Button 
                        className="w-full" 
                        variant={plan.popular ? "default" : "outline"}
                        data-testid={`pricing-cta-${plan.name.toLowerCase()}`}
                      >
                        {plan.cta}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12">Frequently Asked Questions</h2>
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">What are credits?</h3>
                <p className="text-muted-foreground">
                  Credits are used for email discovery operations. Each email lookup typically costs 1 credit. Credits reset monthly based on your plan.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Can I upgrade or downgrade anytime?</h3>
                <p className="text-muted-foreground">
                  Yes! You can change your plan at any time. Upgrades take effect immediately, and downgrades apply at the next billing cycle.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Do unused credits roll over?</h3>
                <p className="text-muted-foreground">
                  Credits reset monthly and don't roll over. However, Enterprise customers can request custom credit packages with rollover options.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Is there a free trial?</h3>
                <p className="text-muted-foreground">
                  Yes! All paid plans come with a 14-day free trial. No credit card required to start.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
