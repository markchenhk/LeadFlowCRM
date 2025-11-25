import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Brain, Target, Sparkles, TrendingUp, Zap, BarChart3, Shield, Globe, Users, Building, Search } from "lucide-react";
import { Link } from "wouter";
import SEO from "@/components/SEO";

export default function FeaturesPage() {
  const features = [
    {
      icon: Brain,
      title: "AI-Powered Lead Discovery",
      description: "Revolutionary AI algorithms analyze millions of data points to identify your perfect prospects automatically",
      benefits: [
        "Machine learning identifies ideal customer profiles",
        "Automatic prospect scoring and prioritization",
        "Continuous learning from your engagement patterns"
      ]
    },
    {
      icon: Target,
      title: "Precision Email Intelligence",
      description: "99.7% accurate email discovery with AI verification. Find decision-makers' emails in seconds, not hours",
      benefits: [
        "Multi-source email verification",
        "Real-time deliverability checking",
        "Catch-all detection and validation"
      ]
    },
    {
      icon: Sparkles,
      title: "Smart Contact Enrichment",
      description: "AI automatically enriches profiles with job titles, company data, and buying signals for targeted outreach",
      benefits: [
        "Automated profile completion",
        "Company firmographic data",
        "Social media profile matching"
      ]
    },
    {
      icon: TrendingUp,
      title: "Predictive Lead Scoring",
      description: "Machine learning identifies high-converting prospects and prioritizes your outreach for maximum ROI",
      benefits: [
        "Behavioral engagement tracking",
        "Intent signal detection",
        "Conversion probability scoring"
      ]
    },
    {
      icon: Zap,
      title: "Automated AI Workflows",
      description: "Set-and-forget automation that discovers, verifies, and organizes leads 24/7 while you focus on closing deals",
      benefits: [
        "Custom workflow builder",
        "Scheduled discovery campaigns",
        "Automatic CRM synchronization"
      ]
    },
    {
      icon: BarChart3,
      title: "Real-Time Intelligence",
      description: "Live data insights and performance analytics powered by AI to optimize your lead generation strategy",
      benefits: [
        "Interactive analytics dashboard",
        "Custom reporting and exports",
        "ROI tracking and optimization"
      ]
    },
    {
      icon: Shield,
      title: "Enterprise Security",
      description: "Bank-level encryption and compliance to protect your valuable business data",
      benefits: [
        "SOC 2 Type II compliant",
        "GDPR and CCPA ready",
        "End-to-end data encryption"
      ]
    },
    {
      icon: Globe,
      title: "Global Coverage",
      description: "Access to millions of verified contacts across 200+ countries and territories",
      benefits: [
        "Multi-language support",
        "Local market intelligence",
        "International data compliance"
      ]
    }
  ];

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": "Features - EasyLeadFlow",
      "description": "Discover EasyLeadFlow's powerful features for AI-powered lead generation, email discovery, and sales automation.",
      "url": "https://easyleadflow.net/features",
      "speakable": {
        "@type": "SpeakableSpecification",
        "cssSelector": ["h1", "h2", ".feature-description"]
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
          "name": "Features",
          "item": "https://easyleadflow.net/features"
        }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "EasyLeadFlow Features",
      "description": "Complete list of AI-powered lead generation features",
      "numberOfItems": 8,
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "AI-Powered Lead Discovery"},
        {"@type": "ListItem", "position": 2, "name": "Precision Email Intelligence"},
        {"@type": "ListItem", "position": 3, "name": "Smart Contact Enrichment"},
        {"@type": "ListItem", "position": 4, "name": "Predictive Lead Scoring"},
        {"@type": "ListItem", "position": 5, "name": "Automated AI Workflows"},
        {"@type": "ListItem", "position": 6, "name": "Real-Time Intelligence"},
        {"@type": "ListItem", "position": 7, "name": "Enterprise Security"},
        {"@type": "ListItem", "position": 8, "name": "Global Coverage"}
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What is AI-powered lead discovery?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "AI-powered lead discovery uses machine learning algorithms to analyze millions of data points and automatically identify your ideal customer profiles, score prospects, and prioritize outreach based on conversion probability."
          }
        },
        {
          "@type": "Question",
          "name": "How does email verification work?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Our email verification uses multi-source verification, real-time deliverability checking, and catch-all detection to ensure 99.7% accuracy in email discovery."
          }
        },
        {
          "@type": "Question",
          "name": "What is contact enrichment?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Contact enrichment automatically completes prospect profiles with job titles, company firmographic data, social media profiles, and buying signals for more targeted and effective outreach."
          }
        },
        {
          "@type": "Question",
          "name": "Can I automate my lead generation workflow?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes! EasyLeadFlow offers automated AI workflows with a custom workflow builder, scheduled discovery campaigns, and automatic CRM synchronization that runs 24/7."
          }
        }
      ]
    }
  ];

  return (
    <>
      <SEO
        title="Features - AI-Powered Lead Generation Tools | EasyLeadFlow"
        description="Discover EasyLeadFlow's powerful features: AI lead discovery, 99.7% accurate email finder, contact enrichment, predictive scoring, and automated workflows for B2B sales teams."
        keywords="lead generation features, AI prospecting tools, email discovery, contact enrichment, lead scoring, sales automation"
        canonical="/features"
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
                <Link href="/features"><a className="text-foreground hover:text-primary transition-colors font-medium">Features</a></Link>
                <Link href="/pricing"><a className="text-foreground hover:text-primary transition-colors">Pricing</a></Link>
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
              Powerful Features for Modern Sales Teams
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
              Everything you need to supercharge your B2B lead generation with AI-powered tools designed for results
            </p>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-16 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="border-2 hover:border-primary/50 transition-all duration-300">
                  <CardHeader>
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                      <feature.icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-2xl">{feature.title}</CardTitle>
                    <CardDescription className="text-base">{feature.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {feature.benefits.map((benefit, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                          <span className="text-sm text-muted-foreground">{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Get Started?</h2>
            <p className="text-xl text-muted-foreground mb-8">
              Join thousands of sales teams using EasyLeadFlow to generate more qualified leads
            </p>
            <Link href="/">
              <Button size="lg" className="text-lg px-8" data-testid="cta-get-started">
                Start Free Trial
              </Button>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
