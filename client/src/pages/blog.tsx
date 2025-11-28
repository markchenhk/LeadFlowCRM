import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Calendar, Clock, User, ArrowRight, BookOpen } from "lucide-react";
import SEO from "@/components/SEO";
import type { BlogPost, BlogCategory } from "@shared/schema";

export default function BlogPage() {
  const { data: posts, isLoading: postsLoading } = useQuery<(BlogPost & { category?: BlogCategory })[]>({
    queryKey: ['/api/blog/posts'],
  });

  const { data: categories } = useQuery<BlogCategory[]>({
    queryKey: ['/api/blog/categories'],
  });

  const { data: featuredPosts } = useQuery<(BlogPost & { category?: BlogCategory })[]>({
    queryKey: ['/api/blog/posts/featured'],
  });

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      "name": "EasyLeadFlow Blog",
      "description": "Expert insights on B2B lead generation, email discovery, sales automation, and CRM best practices.",
      "url": "https://easyleadflow.net/blog",
      "publisher": {
        "@type": "Organization",
        "name": "EasyLeadFlow",
        "logo": "https://easyleadflow.net/logo.png"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://easyleadflow.net/" },
        { "@type": "ListItem", "position": 2, "name": "Blog", "item": "https://easyleadflow.net/blog" }
      ]
    }
  ];

  const formatDate = (date: string | Date | null) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <>
      <SEO
        title="Blog - B2B Lead Generation Tips & Best Practices | EasyLeadFlow"
        description="Expert insights on B2B lead generation, email discovery, sales automation, and CRM best practices. Learn strategies to grow your pipeline and close more deals."
        keywords="lead generation blog, sales tips, B2B marketing, email discovery, sales automation, CRM best practices"
        canonical="/blog"
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-primary/5">
        {/* Navigation */}
        <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link href="/">
                <span className="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Search className="text-primary-foreground" size={16} />
                  </div>
                  <span className="text-xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                    EasyLeadFlow
                  </span>
                </span>
              </Link>
              <div className="hidden md:flex items-center space-x-8">
                <Link href="/features"><span className="text-foreground hover:text-primary transition-colors cursor-pointer">Features</span></Link>
                <Link href="/pricing"><span className="text-foreground hover:text-primary transition-colors cursor-pointer">Pricing</span></Link>
                <Link href="/blog"><span className="text-foreground hover:text-primary transition-colors font-medium cursor-pointer">Blog</span></Link>
                <Link href="/about"><span className="text-foreground hover:text-primary transition-colors cursor-pointer">About</span></Link>
                <Link href="/">
                  <Button variant="default" data-testid="nav-get-started">Get Started Free</Button>
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="py-16 md:py-24 px-4">
          <div className="max-w-7xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full mb-6">
              <BookOpen size={16} />
              <span className="text-sm font-medium">Lead Generation Insights</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              The EasyLeadFlow <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">Blog</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Expert insights on B2B lead generation, email discovery, sales automation, and CRM best practices. 
              Learn strategies to grow your pipeline and close more deals.
            </p>
          </div>
        </section>

        {/* Categories */}
        {categories && categories.length > 0 && (
          <section className="px-4 pb-8">
            <div className="max-w-7xl mx-auto">
              <div className="flex flex-wrap gap-3 justify-center">
                <Badge variant="secondary" className="px-4 py-2 cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors">
                  All Posts
                </Badge>
                {categories.map(category => (
                  <Badge 
                    key={category.id} 
                    variant="outline" 
                    className="px-4 py-2 cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    {category.name}
                  </Badge>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Featured Posts */}
        {featuredPosts && featuredPosts.length > 0 && (
          <section className="py-12 px-4">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-8">Featured Articles</h2>
              <div className="grid md:grid-cols-2 gap-8">
                {featuredPosts.slice(0, 2).map(post => (
                  <Card key={post.id} className="overflow-hidden hover:shadow-lg transition-shadow group">
                    {post.coverImage && (
                      <div className="aspect-video bg-muted overflow-hidden">
                        <img 
                          src={post.coverImage} 
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <CardHeader>
                      {post.category && (
                        <Badge variant="secondary" className="w-fit mb-2">{post.category.name}</Badge>
                      )}
                      <CardTitle className="text-xl group-hover:text-primary transition-colors">
                        <Link href={`/blog/${post.slug}`}>
                          <span className="cursor-pointer">{post.title}</span>
                        </Link>
                      </CardTitle>
                      <CardDescription className="line-clamp-2">{post.excerpt}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1">
                            <User size={14} />
                            {post.authorName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar size={14} />
                            {formatDate(post.publishedAt)}
                          </span>
                        </div>
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {post.readTime} min read
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* All Posts Grid */}
        <section className="py-12 px-4">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl font-bold text-foreground mb-8">Latest Articles</h2>
            
            {postsLoading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <Card key={i}>
                    <Skeleton className="aspect-video" />
                    <CardHeader>
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-4 w-full" />
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : posts && posts.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {posts.map(post => (
                  <Card key={post.id} className="overflow-hidden hover:shadow-lg transition-shadow group">
                    {post.coverImage && (
                      <div className="aspect-video bg-muted overflow-hidden">
                        <img 
                          src={post.coverImage} 
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <CardHeader>
                      {post.category && (
                        <Badge variant="secondary" className="w-fit mb-2">{post.category.name}</Badge>
                      )}
                      <CardTitle className="text-lg group-hover:text-primary transition-colors line-clamp-2">
                        <Link href={`/blog/${post.slug}`}>
                          <span className="cursor-pointer">{post.title}</span>
                        </Link>
                      </CardTitle>
                      <CardDescription className="line-clamp-2">{post.excerpt}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar size={14} />
                          {formatDate(post.publishedAt)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {post.readTime} min
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-foreground mb-2">No articles yet</h3>
                <p className="text-muted-foreground">Check back soon for expert insights on lead generation.</p>
              </div>
            )}
          </div>
        </section>

        {/* Newsletter CTA */}
        <section className="py-16 px-4 bg-primary/5">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-foreground mb-4">Stay Updated</h2>
            <p className="text-muted-foreground mb-8">
              Get the latest lead generation tips and industry insights delivered to your inbox.
            </p>
            <Link href="/">
              <Button size="lg" className="gap-2">
                Get Started Free <ArrowRight size={16} />
              </Button>
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-border py-12 px-4 bg-background">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Search className="text-primary-foreground" size={16} />
                </div>
                <span className="text-lg font-bold">EasyLeadFlow</span>
              </div>
              <div className="flex gap-6 text-sm text-muted-foreground">
                <Link href="/features"><span className="hover:text-foreground cursor-pointer">Features</span></Link>
                <Link href="/pricing"><span className="hover:text-foreground cursor-pointer">Pricing</span></Link>
                <Link href="/blog"><span className="hover:text-foreground cursor-pointer">Blog</span></Link>
                <Link href="/about"><span className="hover:text-foreground cursor-pointer">About</span></Link>
              </div>
              <p className="text-sm text-muted-foreground">
                &copy; {new Date().getFullYear()} EasyLeadFlow. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
