import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogType?: string;
  ogImage?: string;
  noindex?: boolean;
  structuredData?: object | object[];
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  articleSection?: string;
}

export default function SEO({
  title = "EasyLeadFlow - AI-Powered B2B Lead Generation & Email Discovery Platform",
  description = "Generate 10x more qualified B2B leads with our AI-powered platform. Discover emails, enrich contacts, and automate lead generation. 99.7% email accuracy. Free trial available.",
  keywords = "B2B lead generation, email discovery, AI prospecting, contact enrichment, sales leads, email finder, CRM, sales automation, lead discovery platform",
  canonical,
  ogType = "website",
  ogImage = "https://easyleadflow.net/og-image.jpg",
  noindex = false,
  structuredData,
  author = "EasyLeadFlow",
  publishedTime,
  modifiedTime,
  articleSection,
}: SEOProps) {
  const baseUrl = "https://easyleadflow.net";
  const fullCanonical = canonical ? `${baseUrl}${canonical}` : baseUrl;

  const renderStructuredData = () => {
    if (!structuredData) return null;
    
    if (Array.isArray(structuredData)) {
      return structuredData.map((data, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(data)}
        </script>
      ));
    }
    
    return (
      <script type="application/ld+json">
        {JSON.stringify(structuredData)}
      </script>
    );
  };

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />
      
      {/* Robots */}
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      )}
      <meta name="googlebot" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      <meta name="bingbot" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      
      {/* Canonical */}
      <link rel="canonical" href={fullCanonical} />
      
      {/* Language and Locale */}
      <html lang="en" />
      <meta httpEquiv="content-language" content="en-US" />
      
      {/* Viewport and Mobile */}
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="format-detection" content="telephone=no" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <meta name="apple-mobile-web-app-title" content="EasyLeadFlow" />
      
      {/* Theme */}
      <meta name="theme-color" content="#6366f1" />
      <meta name="msapplication-TileColor" content="#6366f1" />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={fullCanonical} />
      <meta property="og:site_name" content="EasyLeadFlow" />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="EasyLeadFlow - AI-Powered B2B Lead Generation" />
      <meta property="og:locale" content="en_US" />
      
      {/* Article specific (for blog posts) */}
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      {modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}
      {articleSection && <meta property="article:section" content={articleSection} />}
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@easyleadflow" />
      <meta name="twitter:creator" content="@easyleadflow" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content="EasyLeadFlow - AI-Powered B2B Lead Generation" />
      
      {/* Additional SEO */}
      <meta name="rating" content="general" />
      <meta name="referrer" content="origin-when-cross-origin" />
      <meta name="application-name" content="EasyLeadFlow" />
      
      {/* Geo targeting (US-based) */}
      <meta name="geo.region" content="US" />
      <meta name="geo.placename" content="United States" />
      
      {/* Business/Product specific */}
      <meta name="product:brand" content="EasyLeadFlow" />
      <meta name="product:availability" content="in stock" />
      <meta name="product:condition" content="new" />
      <meta name="product:price:currency" content="USD" />
      
      {/* Structured Data */}
      {renderStructuredData()}
    </Helmet>
  );
}
