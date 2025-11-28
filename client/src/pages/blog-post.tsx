import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Calendar, Clock, User, ArrowLeft, Share2, Twitter, Linkedin } from "lucide-react";
import SEO from "@/components/SEO";
import type { BlogPost, BlogCategory } from "@shared/schema";

export default function BlogPostPage() {
  const params = useParams();
  const slug = params.slug;

  const { data: post, isLoading, error } = useQuery<BlogPost & { category?: BlogCategory }>({
    queryKey: ['/api/blog/posts/slug', slug],
    enabled: !!slug,
  });

  const { data: relatedPosts } = useQuery<(BlogPost & { category?: BlogCategory })[]>({
    queryKey: ['/api/blog/posts'],
  });

  const formatDate = (date: string | Date | null) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = post?.title || '';

  const structuredData = post ? [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": post.title,
      "description": post.excerpt || post.metaDescription,
      "image": post.coverImage || "https://easyleadflow.net/og-image.png",
      "author": {
        "@type": "Person",
        "name": post.authorName || "EasyLeadFlow Team"
      },
      "publisher": {
        "@type": "Organization",
        "name": "EasyLeadFlow",
        "logo": {
          "@type": "ImageObject",
          "url": "https://easyleadflow.net/logo.png"
        }
      },
      "datePublished": post.publishedAt,
      "dateModified": post.updatedAt,
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": `https://easyleadflow.net/blog/${post.slug}`
      },
      "wordCount": post.content?.split(' ').length || 0,
      "articleSection": post.category?.name || "Lead Generation"
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://easyleadflow.net/" },
        { "@type": "ListItem", "position": 2, "name": "Blog", "item": "https://easyleadflow.net/blog" },
        { "@type": "ListItem", "position": 3, "name": post.title, "item": `https://easyleadflow.net/blog/${post.slug}` }
      ]
    }
  ] : [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <nav className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link href="/">
                <span className="flex items-center space-x-3 cursor-pointer">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Search className="text-primary-foreground" size={16} />
                  </div>
                  <span className="text-xl font-bold">EasyLeadFlow</span>
                </span>
              </Link>
            </div>
          </div>
        </nav>
        <div className="max-w-4xl mx-auto px-4 py-16">
          <Skeleton className="h-8 w-32 mb-4" />
          <Skeleton className="h-12 w-full mb-4" />
          <Skeleton className="h-6 w-3/4 mb-8" />
          <Skeleton className="aspect-video w-full mb-8" />
          <div className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Article Not Found</h1>
          <p className="text-muted-foreground mb-6">The article you're looking for doesn't exist or has been removed.</p>
          <Link href="/blog">
            <Button>
              <ArrowLeft className="mr-2" size={16} />
              Back to Blog
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const filteredRelatedPosts = relatedPosts?.filter(p => 
    p.id !== post.id && p.status === 'published'
  ).slice(0, 3);

  return (
    <>
      <SEO
        title={`${post.metaTitle || post.title} | EasyLeadFlow Blog`}
        description={post.metaDescription || post.excerpt || `Read ${post.title} on the EasyLeadFlow blog.`}
        keywords={post.metaKeywords || "lead generation, B2B sales, email discovery"}
        canonical={`/blog/${post.slug}`}
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-background">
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

        {/* Back to Blog */}
        <div className="max-w-4xl mx-auto px-4 pt-8">
          <Link href="/blog">
            <Button variant="ghost" className="gap-2 mb-8">
              <ArrowLeft size={16} />
              Back to Blog
            </Button>
          </Link>
        </div>

        {/* Article Header */}
        <article className="max-w-4xl mx-auto px-4 pb-16">
          <header className="mb-8">
            {post.category && (
              <Badge variant="secondary" className="mb-4">{post.category.name}</Badge>
            )}
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-6 leading-tight">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="text-xl text-muted-foreground mb-6">{post.excerpt}</p>
            )}
            <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground border-b border-border pb-6">
              <div className="flex items-center gap-2">
                {post.authorImage ? (
                  <img src={post.authorImage} alt={post.authorName || ''} className="w-10 h-10 rounded-full" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User size={20} className="text-primary" />
                  </div>
                )}
                <div>
                  <p className="font-medium text-foreground">{post.authorName}</p>
                  {post.authorBio && <p className="text-xs">{post.authorBio}</p>}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <Calendar size={14} />
                  {formatDate(post.publishedAt)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={14} />
                  {post.readTime} min read
                </span>
              </div>
            </div>
          </header>

          {/* Cover Image */}
          {post.coverImage && (
            <div className="aspect-video rounded-xl overflow-hidden mb-8">
              <img 
                src={post.coverImage} 
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Article Content */}
          <div 
            className="prose prose-lg dark:prose-invert max-w-none mb-12"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              {post.tags.map((tag, index) => (
                <Badge key={index} variant="outline">{tag}</Badge>
              ))}
            </div>
          )}

          {/* Share */}
          <div className="flex items-center gap-4 py-6 border-t border-border">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <Share2 size={16} />
              Share this article:
            </span>
            <a 
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <Twitter size={20} />
            </a>
            <a 
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <Linkedin size={20} />
            </a>
          </div>
        </article>

        {/* Related Posts */}
        {filteredRelatedPosts && filteredRelatedPosts.length > 0 && (
          <section className="bg-muted/50 py-16 px-4">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-8">Related Articles</h2>
              <div className="grid md:grid-cols-3 gap-6">
                {filteredRelatedPosts.map(relatedPost => (
                  <Link key={relatedPost.id} href={`/blog/${relatedPost.slug}`}>
                    <div className="bg-background rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer h-full">
                      {relatedPost.coverImage && (
                        <div className="aspect-video">
                          <img 
                            src={relatedPost.coverImage} 
                            alt={relatedPost.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-4">
                        <h3 className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-2">
                          {relatedPost.title}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                          {relatedPost.excerpt}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="py-16 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-foreground mb-4">Ready to Generate More Leads?</h2>
            <p className="text-muted-foreground mb-8">
              Start discovering high-quality B2B leads with EasyLeadFlow's AI-powered platform.
            </p>
            <Link href="/">
              <Button size="lg">Get Started Free</Button>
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
