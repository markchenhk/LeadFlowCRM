import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowRight, Search, Users, Building, Target, BarChart3, Zap, Shield, Globe, Brain, Sparkles, TrendingUp, Mail, Database, CheckCircle, Star, Quote, ChevronDown, ChevronUp, Clock, Rocket, Award, Lock, RefreshCw, FileText, Linkedin, Building2, Factory, ShoppingBag, Laptop, Briefcase, Heart, Menu, X } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import SEO from "@/components/SEO";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";

interface LandingPageProps {
  onGetStarted: () => void;
  onGoHome?: () => void;
}

export default function LandingPage({ onGetStarted, onGoHome }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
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
        "https://www.facebook.com/profile.php?id=61584085366738"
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
        },
        {
          "@type": "Question",
          "name": "How long does it take to see results?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Most users see their first qualified leads within minutes of signing up. Our AI works 24/7, continuously discovering and verifying prospects while you focus on closing deals."
          }
        },
        {
          "@type": "Question",
          "name": "Can I import my existing contacts?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes! EasyLeadFlow supports CSV import for bulk contact uploads. You can also enrich your existing contacts with our AI-powered data enrichment features."
          }
        },
        {
          "@type": "Question",
          "name": "What makes EasyLeadFlow different from other lead generation tools?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Unlike traditional tools, EasyLeadFlow uses advanced AI to not just find leads, but find the RIGHT leads. Our machine learning algorithms analyze your best customers and find similar prospects with high conversion potential."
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
      description: "Revolutionary AI algorithms analyze millions of data points to identify your perfect prospects automatically. Our machine learning models learn from your best customers to find similar high-value leads.",
      benefits: ["Automatic ICP matching", "Behavioral analysis", "Predictive scoring"]
    },
    {
      icon: Target,
      title: "Precision Email Intelligence",
      description: "99.7% accurate email discovery with AI verification. Find decision-makers' emails in seconds, not hours. Multi-source validation ensures deliverability.",
      benefits: ["Multi-source verification", "Real-time validation", "Catch-all detection"]
    },
    {
      icon: Sparkles,
      title: "Smart Contact Enrichment",
      description: "AI automatically enriches profiles with job titles, company data, and buying signals for targeted outreach. Get 50+ data points on every prospect.",
      benefits: ["Job title detection", "Company firmographics", "Social profiles"]
    },
    {
      icon: TrendingUp,
      title: "Predictive Lead Scoring",
      description: "Machine learning identifies high-converting prospects and prioritizes your outreach for maximum ROI. Focus on leads most likely to convert.",
      benefits: ["Conversion prediction", "Priority ranking", "Score explanations"]
    },
    {
      icon: Zap,
      title: "Automated AI Workflows",
      description: "Set-and-forget automation that discovers, verifies, and organizes leads 24/7 while you focus on closing deals. Build custom workflows without coding.",
      benefits: ["24/7 automation", "Custom triggers", "CRM sync"]
    },
    {
      icon: BarChart3,
      title: "Real-Time Intelligence",
      description: "Live data insights and performance analytics powered by AI to optimize your lead generation strategy. Track every metric that matters.",
      benefits: ["Live dashboards", "Custom reports", "ROI tracking"]
    }
  ];

  const howItWorks = [
    {
      step: 1,
      icon: Search,
      title: "Define Your Ideal Customer",
      description: "Tell our AI about your perfect customer. Industry, company size, job titles, location - the more you share, the smarter our targeting becomes. Our system learns from your existing customers to identify patterns."
    },
    {
      step: 2,
      icon: Brain,
      title: "AI Discovers & Verifies",
      description: "Our AI scans millions of companies and contacts, finding prospects that match your criteria. Every email is verified in real-time with 99.7% accuracy through multi-source validation."
    },
    {
      step: 3,
      icon: Database,
      title: "Enrich & Score Leads",
      description: "Each prospect is enriched with 50+ data points including job titles, company info, social profiles, and buying signals. Our predictive scoring ranks leads by conversion probability."
    },
    {
      step: 4,
      icon: Rocket,
      title: "Export & Convert",
      description: "Export verified leads to your CRM or download as CSV. With accurate data and prioritized lists, your sales team can focus on closing deals instead of data entry."
    }
  ];

  const testimonials = [
    {
      quote: "EasyLeadFlow transformed our outbound sales. We went from 50 leads per month to over 500 qualified prospects. The AI accuracy is incredible - almost every email we send actually gets delivered.",
      author: "Sarah Chen",
      role: "VP of Sales",
      company: "TechScale Solutions",
      rating: 5,
      metric: "10x more leads"
    },
    {
      quote: "We used to spend hours researching each prospect. Now our AI finds and verifies leads automatically. Our sales team saves 20+ hours per week and closes more deals than ever.",
      author: "Michael Rodriguez",
      role: "Sales Director",
      company: "GrowthFirst Agency",
      rating: 5,
      metric: "20 hours saved weekly"
    },
    {
      quote: "The contact enrichment feature is a game-changer. Having detailed company data and social profiles for every lead lets us personalize every outreach. Our response rates tripled.",
      author: "Emily Watson",
      role: "Head of Business Development",
      company: "InnovateCorp",
      rating: 5,
      metric: "3x response rates"
    }
  ];

  const useCases = [
    {
      icon: Laptop,
      industry: "SaaS & Technology",
      title: "Scale Your Sales Pipeline",
      description: "Find tech decision-makers at companies actively evaluating software solutions. Target by tech stack, company size, and buying signals.",
      results: ["75% faster prospecting", "2x demo bookings", "Higher quality leads"]
    },
    {
      icon: Building2,
      industry: "Professional Services",
      title: "Win More Enterprise Clients",
      description: "Identify and reach C-suite executives at target accounts. Build relationships with verified contact data and personalized insights.",
      results: ["40% shorter sales cycle", "Better targeting", "Higher close rates"]
    },
    {
      icon: Factory,
      industry: "Manufacturing & Industrial",
      title: "Reach Procurement Teams",
      description: "Connect with purchasing managers and operations leaders at manufacturing companies. Find contacts at specific plants and facilities.",
      results: ["Direct buyer access", "Verified contacts", "Global coverage"]
    },
    {
      icon: ShoppingBag,
      industry: "E-commerce & Retail",
      title: "Partner with Growing Brands",
      description: "Discover e-commerce businesses and retail buyers looking for new suppliers and partners. Target by revenue, product category, and growth stage.",
      results: ["Qualified partnerships", "Revenue insights", "Growth signals"]
    },
    {
      icon: Briefcase,
      industry: "Financial Services",
      title: "Connect with Decision Makers",
      description: "Find finance executives, CFOs, and investment professionals. Compliance-friendly data collection with enterprise security.",
      results: ["Compliant outreach", "C-suite access", "Verified data"]
    },
    {
      icon: Heart,
      industry: "Healthcare & Life Sciences",
      title: "Reach Healthcare Leaders",
      description: "Connect with hospital administrators, practice managers, and healthcare executives. HIPAA-conscious data handling for sensitive industries.",
      results: ["Healthcare focus", "Admin contacts", "Secure platform"]
    }
  ];

  const faqs = [
    {
      question: "How accurate is EasyLeadFlow's email discovery?",
      answer: "EasyLeadFlow provides 99.7% email accuracy through multi-source verification and AI-powered validation. We use multiple data sources and real-time verification to ensure you get valid, deliverable email addresses. Our catch-all detection identifies risky emails before they hurt your sender reputation."
    },
    {
      question: "How does AI-powered lead discovery work?",
      answer: "Our AI algorithms analyze millions of data points including company information, job titles, industry patterns, and behavioral signals to identify and prioritize your ideal prospects automatically. The system learns from your existing customers to find similar high-value leads, continuously improving its recommendations over time."
    },
    {
      question: "Can I try EasyLeadFlow for free?",
      answer: "Yes! We offer a free plan with 50 email discovery credits per month. No credit card required to get started. You'll get full access to our core features so you can experience the power of AI-driven lead generation before committing to a paid plan."
    },
    {
      question: "What integrations does EasyLeadFlow support?",
      answer: "EasyLeadFlow integrates with popular CRMs including Odoo, Salesforce, HubSpot, and more. We offer API access for custom integrations and support CSV import/export for data portability. Our webhooks let you connect with thousands of apps through Zapier and similar platforms."
    },
    {
      question: "Is my data secure with EasyLeadFlow?",
      answer: "Absolutely. We use bank-level 256-bit encryption, are SOC 2 Type II compliant, and follow GDPR and CCPA guidelines to protect your business data. Your prospect lists and customer data are never shared or sold. We maintain strict access controls and regular security audits."
    },
    {
      question: "How long does it take to see results?",
      answer: "Most users see their first qualified leads within minutes of signing up. Our AI works 24/7, continuously discovering and verifying prospects while you focus on closing deals. The more you use the platform, the smarter it gets at finding your ideal customers."
    },
    {
      question: "Can I import my existing contacts?",
      answer: "Yes! EasyLeadFlow supports CSV import for bulk contact uploads. You can also enrich your existing contacts with our AI-powered data enrichment features, adding missing emails, job titles, company data, and social profiles to your current database."
    },
    {
      question: "What makes EasyLeadFlow different from other lead generation tools?",
      answer: "Unlike traditional tools that just provide lists, EasyLeadFlow uses advanced AI to find the RIGHT leads. Our machine learning algorithms analyze your best customers and find similar prospects with high conversion potential. We combine discovery, verification, enrichment, and scoring in one platform."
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

  const stats = [
    { value: "10M+", label: "Verified Contacts", icon: Users },
    { value: "99.7%", label: "Email Accuracy", icon: CheckCircle },
    { value: "50K+", label: "Happy Users", icon: Heart },
    { value: "200+", label: "Countries Covered", icon: Globe }
  ];

  const trustBadges = [
    { icon: Shield, label: "SOC 2 Compliant", description: "Enterprise-grade security" },
    { icon: Lock, label: "GDPR Ready", description: "EU data protection" },
    { icon: Award, label: "99.9% Uptime", description: "Reliable service" },
    { icon: RefreshCw, label: "Daily Updates", description: "Fresh data always" }
  ];

  return (
    <>
      <SEO
        title="EasyLeadFlow - AI-Powered B2B Lead Generation & Email Discovery Platform"
        description="Generate 10x more qualified B2B leads with our AI-powered platform. Discover emails, enrich contacts, and automate lead generation. 99.7% email accuracy. Free trial available."
        keywords="B2B lead generation, email discovery, AI prospecting, contact enrichment, sales leads, email finder, CRM, sales automation, lead discovery platform, sales intelligence, prospect finder"
        canonical="/"
        structuredData={structuredData}
      />
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-primary/5">
      {/* Navigation */}
      <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50" role="navigation" aria-label="Main navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center space-x-2 sm:space-x-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => window.location.href = '/'} data-testid="landing-logo-home-link">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Search className="text-primary-foreground" size={16} />
              </div>
              <div>
                <span className="font-bold text-base sm:text-lg">EasyLeadFlow</span>
                <span className="text-xs text-muted-foreground ml-2 hidden lg:inline">B2B Lead Discovery Platform</span>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-4">
              <Link href="/features">
                <Button variant="ghost" size="sm" data-testid="nav-features">
                  Features
                </Button>
              </Link>
              <Link href="/pricing">
                <Button variant="ghost" size="sm" data-testid="nav-pricing">
                  Pricing
                </Button>
              </Link>
              <Link href="/about">
                <Button variant="ghost" size="sm" data-testid="nav-about">
                  About
                </Button>
              </Link>
              <Link href="/blog">
                <Button variant="ghost" size="sm" data-testid="nav-blog">
                  Blog
                </Button>
              </Link>
              <Button onClick={onGetStarted} size="sm" variant="outline" data-testid="nav-login">
                Sign In
              </Button>
              <Button onClick={onGetStarted} className="btn-primary" size="sm" data-testid="nav-signup">
                Get Started Free
              </Button>
            </div>
            
            {/* Mobile Navigation */}
            <div className="flex md:hidden items-center space-x-2">
              <Button onClick={onGetStarted} className="btn-primary" size="sm" data-testid="nav-signup-mobile">
                Get Started
              </Button>
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="sm" className="p-2" data-testid="mobile-nav-toggle">
                    <Menu size={24} />
                    <span className="sr-only">Open menu</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[280px] p-0">
                  <div className="flex flex-col h-full">
                    <div className="p-4 border-b border-border">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                          <Search className="text-primary-foreground" size={16} />
                        </div>
                        <span className="font-bold text-lg">EasyLeadFlow</span>
                      </div>
                    </div>
                    <nav className="flex-1 p-4">
                      <ul className="space-y-2">
                        <li>
                          <Link href="/features" onClick={() => setMobileMenuOpen(false)}>
                            <span className="flex items-center px-3 py-3 rounded-lg text-base font-medium hover:bg-accent transition-colors">
                              Features
                            </span>
                          </Link>
                        </li>
                        <li>
                          <Link href="/pricing" onClick={() => setMobileMenuOpen(false)}>
                            <span className="flex items-center px-3 py-3 rounded-lg text-base font-medium hover:bg-accent transition-colors">
                              Pricing
                            </span>
                          </Link>
                        </li>
                        <li>
                          <Link href="/about" onClick={() => setMobileMenuOpen(false)}>
                            <span className="flex items-center px-3 py-3 rounded-lg text-base font-medium hover:bg-accent transition-colors">
                              About
                            </span>
                          </Link>
                        </li>
                        <li>
                          <Link href="/blog" onClick={() => setMobileMenuOpen(false)}>
                            <span className="flex items-center px-3 py-3 rounded-lg text-base font-medium hover:bg-accent transition-colors">
                              Blog
                            </span>
                          </Link>
                        </li>
                      </ul>
                    </nav>
                    <div className="p-4 border-t border-border space-y-3">
                      <Button 
                        onClick={() => { setMobileMenuOpen(false); onGetStarted(); }} 
                        variant="outline" 
                        className="w-full"
                        data-testid="mobile-nav-login"
                      >
                        Sign In
                      </Button>
                      <Button 
                        onClick={() => { setMobileMenuOpen(false); onGetStarted(); }} 
                        className="btn-primary w-full"
                        data-testid="mobile-nav-signup"
                      >
                        Get Started Free
                      </Button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </nav>

      <main>
        {/* Hero Section */}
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

        {/* Stats Bar */}
        <section className="py-8 px-4 sm:px-6 lg:px-8 bg-primary/5 border-y border-border" aria-label="Platform statistics">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {stats.map((stat, index) => (
                <div key={index} className="flex flex-col items-center" data-testid={`stat-${index}`}>
                  <stat.icon className="h-6 w-6 text-primary mb-2" />
                  <span className="text-2xl sm:text-3xl font-bold">{stat.value}</span>
                  <span className="text-sm text-muted-foreground">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8" id="how-it-works" role="region" aria-labelledby="how-it-works-heading">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4">Simple 4-Step Process</Badge>
              <h2 id="how-it-works-heading" className="text-3xl sm:text-4xl font-bold mb-4" data-testid="how-it-works-title">
                How EasyLeadFlow Works
              </h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                From defining your ideal customer to closing deals - our AI handles the heavy lifting so you can focus on what matters: building relationships.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {howItWorks.map((step, index) => (
                <div key={index} className="relative" data-testid={`how-it-works-step-${index}`}>
                  {index < howItWorks.length - 1 && (
                    <div className="hidden lg:block absolute top-12 left-full w-full h-0.5 bg-gradient-to-r from-primary/50 to-transparent -translate-x-4" />
                  )}
                  <Card className="border-2 hover:border-primary/20 transition-colors h-full">
                    <CardHeader className="text-center pb-4">
                      <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                        {step.step}
                      </div>
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                        <step.icon className="h-6 w-6 text-primary" />
                      </div>
                      <CardTitle className="text-lg">{step.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription className="text-base text-center leading-relaxed">
                        {step.description}
                      </CardDescription>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-muted/20" id="features" role="region" aria-labelledby="features-heading">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4">Powerful Features</Badge>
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
                <Card key={index} className="border-2 hover:border-primary/20 transition-colors h-full" data-testid={`feature-card-${index}`}>
                  <CardHeader>
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <feature.icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <CardDescription className="text-base leading-relaxed">
                      {feature.description}
                    </CardDescription>
                    <ul className="space-y-2">
                      {feature.benefits.map((benefit, benefitIndex) => (
                        <li key={benefitIndex} className="flex items-center text-sm text-muted-foreground">
                          <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                          {benefit}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8" id="testimonials" role="region" aria-labelledby="testimonials-heading">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4">Customer Success Stories</Badge>
              <h2 id="testimonials-heading" className="text-3xl sm:text-4xl font-bold mb-4" data-testid="testimonials-title">
                Trusted by Sales Leaders Worldwide
              </h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                See how companies like yours are transforming their sales pipeline with EasyLeadFlow's AI-powered lead generation.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {testimonials.map((testimonial, index) => (
                <Card key={index} className="border-2 hover:shadow-lg transition-all" data-testid={`testimonial-card-${index}`}>
                  <CardHeader className="pb-4">
                    <div className="flex items-center space-x-1 mb-4">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                      ))}
                    </div>
                    <Badge variant="secondary" className="w-fit">{testimonial.metric}</Badge>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <blockquote className="text-muted-foreground italic leading-relaxed">
                      "{testimonial.quote}"
                    </blockquote>
                    <div className="flex items-center space-x-3 pt-4 border-t">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{testimonial.author}</p>
                        <p className="text-xs text-muted-foreground">{testimonial.role}, {testimonial.company}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Use Cases Section */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-muted/20" id="use-cases" role="region" aria-labelledby="use-cases-heading">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4">Industry Solutions</Badge>
              <h2 id="use-cases-heading" className="text-3xl sm:text-4xl font-bold mb-4" data-testid="use-cases-title">
                Built for Every B2B Industry
              </h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                Whether you're in tech, manufacturing, or professional services, EasyLeadFlow adapts to your industry's unique requirements.
              </p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {useCases.map((useCase, index) => (
                <Card key={index} className="border hover:border-primary/30 transition-colors" data-testid={`use-case-card-${index}`}>
                  <CardHeader className="pb-4">
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <useCase.icon className="h-5 w-5 text-primary" />
                      </div>
                      <Badge variant="secondary">{useCase.industry}</Badge>
                    </div>
                    <CardTitle className="text-lg">{useCase.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {useCase.description}
                    </p>
                    <ul className="space-y-1">
                      {useCase.results.map((result, resultIndex) => (
                        <li key={resultIndex} className="flex items-center text-xs text-green-600 dark:text-green-400">
                          <CheckCircle className="h-3 w-3 mr-2 flex-shrink-0" />
                          {result}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Trust Section */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4">Enterprise Ready</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" data-testid="trust-title">
                Built for Security & Scale
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Enterprise-grade security and compliance for teams of all sizes.
              </p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {trustBadges.map((badge, index) => (
                <Card key={index} className="border text-center p-6" data-testid={`trust-badge-${index}`}>
                  <badge.icon className="h-8 w-8 text-primary mx-auto mb-3" />
                  <h3 className="font-semibold text-sm mb-1">{badge.label}</h3>
                  <p className="text-xs text-muted-foreground">{badge.description}</p>
                </Card>
              ))}
            </div>

            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div className="space-y-2" data-testid="trust-stat-1">
                <div className="flex items-center justify-center">
                  <TrendingUp className="h-8 w-8 text-primary mr-2" />
                  <span className="text-3xl sm:text-4xl font-bold">500%</span>
                </div>
                <p className="text-muted-foreground">Average Lead Increase</p>
                <p className="text-xs text-muted-foreground">Compared to manual prospecting methods</p>
              </div>
              <div className="space-y-2" data-testid="trust-stat-2">
                <div className="flex items-center justify-center">
                  <Clock className="h-8 w-8 text-primary mr-2" />
                  <span className="text-3xl sm:text-4xl font-bold">20hrs</span>
                </div>
                <p className="text-muted-foreground">Saved Per Week</p>
                <p className="text-xs text-muted-foreground">On average per sales representative</p>
              </div>
              <div className="space-y-2" data-testid="trust-stat-3">
                <div className="flex items-center justify-center">
                  <Brain className="h-8 w-8 text-primary mr-2" />
                  <span className="text-3xl sm:text-4xl font-bold">99.7%</span>
                </div>
                <p className="text-muted-foreground">AI Accuracy Rate</p>
                <p className="text-xs text-muted-foreground">Industry-leading email verification</p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-muted/20" id="pricing" role="region" aria-labelledby="pricing-heading">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4">Simple Pricing</Badge>
              <h2 id="pricing-heading" className="text-3xl sm:text-4xl font-bold mb-4" data-testid="pricing-title">
                Choose the Plan That Fits Your Needs
              </h2>
              <p className="text-xl text-muted-foreground" data-testid="pricing-description">
                Start free and scale as your business grows. No hidden fees, cancel anytime.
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

        {/* FAQ Section */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8" id="faq" role="region" aria-labelledby="faq-heading">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="outline" className="mb-4">FAQ</Badge>
              <h2 id="faq-heading" className="text-3xl sm:text-4xl font-bold mb-4" data-testid="faq-title">
                Frequently Asked Questions
              </h2>
              <p className="text-xl text-muted-foreground">
                Everything you need to know about EasyLeadFlow. Can't find the answer you're looking for? Contact our support team.
              </p>
            </div>
            
            <Accordion type="single" collapsible className="w-full space-y-4">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="border rounded-lg px-6" data-testid={`faq-item-${index}`}>
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed pb-4">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-20 px-4 sm:px-6 lg:px-8 bg-primary/5">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-bold mb-6" data-testid="cta-title">
              Ready to Transform Your Sales Pipeline?
            </h2>
            <p className="text-xl text-muted-foreground mb-8" data-testid="cta-description">
              Join thousands of sales teams already using EasyLeadFlow to generate more qualified leads. 
              Start free today - no credit card required.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                onClick={onGetStarted} 
                size="lg" 
                className="btn-primary text-lg px-8 py-3"
                data-testid="cta-button"
              >
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="text-lg px-8 py-3"
              >
                Schedule a Demo
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-6">
              No credit card required. Free plan includes 50 credits per month.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            {/* Brand Column */}
            <div className="md:col-span-1">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Search className="text-primary-foreground" size={16} />
                </div>
                <span className="font-bold text-lg">EasyLeadFlow</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                AI-powered B2B lead generation platform helping sales teams discover, verify, and convert high-quality prospects.
              </p>
              <div className="flex space-x-4">
                <a href="https://linkedin.com/company/easyleadflow" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors" aria-label="LinkedIn">
                  <Linkedin className="h-5 w-5" />
                </a>
                <a href="https://www.facebook.com/profile.php?id=61584085366738" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors" aria-label="Facebook">
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                </a>
              </div>
            </div>

            {/* Product Column */}
            <div>
              <h3 className="font-semibold mb-4">Product</h3>
              <ul className="space-y-3 text-sm">
                <li><Link href="/features" className="text-muted-foreground hover:text-foreground transition-colors">Features</Link></li>
                <li><Link href="/pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</Link></li>
                <li><a href="#how-it-works" className="text-muted-foreground hover:text-foreground transition-colors">How It Works</a></li>
                <li><a href="#use-cases" className="text-muted-foreground hover:text-foreground transition-colors">Use Cases</a></li>
                <li><a href="#faq" className="text-muted-foreground hover:text-foreground transition-colors">FAQ</a></li>
              </ul>
            </div>

            {/* Company Column */}
            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <ul className="space-y-3 text-sm">
                <li><Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">About Us</Link></li>
                <li><Link href="/blog" className="text-muted-foreground hover:text-foreground transition-colors">Blog</Link></li>
                <li><a href="mailto:contact@easyleadflow.com" className="text-muted-foreground hover:text-foreground transition-colors">Contact</a></li>
                <li><a href="mailto:careers@easyleadflow.com" className="text-muted-foreground hover:text-foreground transition-colors">Careers</a></li>
                <li><a href="mailto:press@easyleadflow.com" className="text-muted-foreground hover:text-foreground transition-colors">Press</a></li>
              </ul>
            </div>

            {/* Legal Column */}
            <div>
              <h3 className="font-semibold mb-4">Legal</h3>
              <ul className="space-y-3 text-sm">
                <li><a href="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">Privacy Policy</a></li>
                <li><a href="/terms" className="text-muted-foreground hover:text-foreground transition-colors">Terms of Service</a></li>
                <li><a href="/gdpr" className="text-muted-foreground hover:text-foreground transition-colors">GDPR Compliance</a></li>
                <li><a href="/security" className="text-muted-foreground hover:text-foreground transition-colors">Security</a></li>
              </ul>
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="border-t border-border pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-muted-foreground mb-4 md:mb-0">
              © 2024 EasyLeadFlow. All rights reserved.
            </p>
            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
              <span className="flex items-center">
                <Shield className="h-4 w-4 mr-1" />
                SOC 2 Compliant
              </span>
              <span className="flex items-center">
                <Lock className="h-4 w-4 mr-1" />
                GDPR Ready
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
    </>
  );
}
