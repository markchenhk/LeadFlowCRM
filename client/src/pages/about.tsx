import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Target, Users, Zap } from "lucide-react";
import { Link } from "wouter";
import SEO from "@/components/SEO";

export default function AboutPage() {
  const values = [
    {
      icon: Target,
      title: "Mission-Driven",
      description: "We're on a mission to democratize B2B lead generation and make powerful sales tools accessible to businesses of all sizes."
    },
    {
      icon: Users,
      title: "Customer-First",
      description: "Every feature we build starts with our customers' needs. Your success is our success."
    },
    {
      icon: Zap,
      title: "Innovation",
      description: "We leverage cutting-edge AI and machine learning to continuously improve lead quality and discovery accuracy."
    }
  ];

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "EasyLeadFlow",
      "description": "AI-powered B2B lead generation and email discovery platform helping sales teams generate qualified leads efficiently.",
      "url": "https://easyleadflow.net",
      "foundingDate": "2024",
      "email": "contact@easyleadflow.com",
      "logo": "https://easyleadflow.net/logo.png",
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "US"
      },
      "sameAs": [
        "https://www.linkedin.com/company/easyleadflow",
        "https://twitter.com/easyleadflow"
      ],
      "knowsAbout": [
        "B2B Lead Generation",
        "Email Discovery",
        "Sales Automation",
        "CRM Integration",
        "Contact Enrichment",
        "AI-Powered Prospecting"
      ],
      "numberOfEmployees": {
        "@type": "QuantitativeValue",
        "value": "10-50"
      },
      "slogan": "AI That Never Sleeps"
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
          "name": "About",
          "item": "https://easyleadflow.net/about"
        }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": "About EasyLeadFlow",
      "description": "Learn about EasyLeadFlow's mission to revolutionize B2B lead generation with AI-powered tools.",
      "url": "https://easyleadflow.net/about",
      "mainEntity": {
        "@type": "Organization",
        "name": "EasyLeadFlow"
      }
    }
  ];

  return (
    <>
      <SEO
        title="About Us - B2B Lead Generation Platform | EasyLeadFlow"
        description="Learn about EasyLeadFlow's mission to revolutionize B2B lead generation with AI-powered tools. Trusted by sales teams worldwide for accurate email discovery and contact enrichment."
        keywords="about EasyLeadFlow, lead generation company, B2B sales software, AI prospecting platform"
        canonical="/about"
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
                <Link href="/pricing"><a className="text-foreground hover:text-primary transition-colors">Pricing</a></Link>
                <Link href="/about"><a className="text-foreground hover:text-primary transition-colors font-medium">About</a></Link>
                <Link href="/">
                  <Button variant="default" data-testid="nav-get-started">Get Started Free</Button>
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent">
              Revolutionizing B2B Lead Generation
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              EasyLeadFlow is transforming how sales teams discover, verify, and engage with qualified prospects using AI-powered intelligence.
            </p>
          </div>
        </section>

        {/* Story Section */}
        <section className="py-16 px-4">
          <div className="max-w-4xl mx-auto">
            <Card className="border-2">
              <CardContent className="p-8">
                <h2 className="text-3xl font-bold mb-6">Our Story</h2>
                <div className="space-y-4 text-muted-foreground">
                  <p>
                    Founded in 2024, EasyLeadFlow was born from a simple frustration: lead generation was too time-consuming, 
                    expensive, and inaccurate. Sales teams spent countless hours manually researching prospects, verifying 
                    emails, and enriching contact data—time that should have been spent closing deals.
                  </p>
                  <p>
                    We set out to change that. By combining advanced artificial intelligence, machine learning, and extensive 
                    data networks, we created a platform that automates the entire lead discovery process while maintaining 
                    industry-leading accuracy of 99.7%.
                  </p>
                  <p>
                    Today, EasyLeadFlow powers thousands of sales teams worldwide, helping them generate more qualified leads, 
                    accelerate their sales pipeline, and close more deals—all while saving time and reducing costs.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12">Our Values</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {values.map((value, index) => (
                <Card key={index} className="border-2 text-center">
                  <CardContent className="p-8">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <value.icon className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-bold mb-3">{value.title}</h3>
                    <p className="text-muted-foreground">{value.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
              <div>
                <div className="text-4xl font-bold text-primary mb-2">99.7%</div>
                <div className="text-muted-foreground">Email Accuracy</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-primary mb-2">10M+</div>
                <div className="text-muted-foreground">Contacts Discovered</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-primary mb-2">5,000+</div>
                <div className="text-muted-foreground">Active Users</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-primary mb-2">200+</div>
                <div className="text-muted-foreground">Countries Covered</div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Join Thousands of Successful Sales Teams</h2>
            <p className="text-xl text-muted-foreground mb-8">
              Start generating more qualified leads today with EasyLeadFlow
            </p>
            <Link href="/">
              <Button size="lg" className="text-lg px-8" data-testid="cta-get-started">
                Get Started Free
              </Button>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
