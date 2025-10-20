import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogType?: string;
  ogImage?: string;
  noindex?: boolean;
  structuredData?: object;
}

export default function SEO({
  title = "EasyLeadFlow - AI-Powered B2B Lead Generation & Email Discovery Platform",
  description = "Generate 10x more qualified B2B leads with our AI-powered platform. Discover emails, enrich contacts, and automate lead generation. 99.7% email accuracy. Free trial available.",
  keywords = "B2B lead generation, email discovery, AI prospecting, contact enrichment, sales leads, email finder, CRM, sales automation, lead discovery platform",
  canonical,
  ogType = "website",
  ogImage = "https://easyleadflow.repl.co/og-image.jpg",
  noindex = false,
  structuredData,
}: SEOProps) {
  const baseUrl = "https://easyleadflow.repl.co";
  const fullCanonical = canonical ? `${baseUrl}${canonical}` : baseUrl;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      )}
      
      <link rel="canonical" href={fullCanonical} />
      
      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={fullCanonical} />
      <meta property="og:site_name" content="EasyLeadFlow" />
      <meta property="og:image" content={ogImage} />
      <meta property="og:locale" content="en_US" />
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      
      {/* Structured Data */}
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      )}
    </Helmet>
  );
}
