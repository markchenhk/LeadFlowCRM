# SEO Implementation Gap Analysis

Based on the [SEO Analysis Report](SEO_ANALYSIS_REPORT.md) and a review of the current codebase (as of Nov 22, 2025), this document outlines the specific gaps between the current implementation and the target SEO roadmap.

## 1. Technical SEO & Crawling

### Robots.txt Configuration (`app/robots.ts`)
- **Current Status**: Explicitly disallows `/api/` and `/_next/` for all bots, including Googlebot.
- **Gap**: Google's documentation advises against blocking resources required to render the page. If client-side components fetch data from `/api/` to render content (e.g., price, availability), Googlebot will not see it.
- **Recommendation**:
  - Allow `/api/` for Googlebot if used for public content hydration.
  - Ensure `_next/static` (CSS/JS) is accessible.

### Sitemap Strategy (`app/sitemap.ts`)
- **Current Status**: Fully dynamic sitemap using Next.js MetadataRoute. Fetches Products, Partners, News, and Solutions from DB.
- **Gap**:
  - **Image Sitemap**: The `generateImageSitemap` function is commented out. Product images are critical for e-commerce visibility.
  - **Legacy File**: A static `public/sitemap.xml` was mentioned in reports but `app/sitemap.ts` takes precedence. Ensure no conflicts.
- **Recommendation**: Uncomment and implement the image sitemap logic, integrating standard sitemap extensions.

### Rendering & Bot Detection (`middleware.ts`)
- **Current Status**: Uses `detectAdvancedBot` to potentially serve different content or headers (`X-Search-Engine-Crawler`).
- **Gap**: This "Dynamic Rendering" approach is now considered a workaround by Google. Next.js App Router's Server Components (RSC) provide native HTML that doesn't require such middleware, reducing complexity and "cloaking" risks.
- **Recommendation**: Audit `middleware.ts` to see if it can be removed in favor of standard Next.js SSR.

## 2. Structured Data (Schema.org)

### Product Schema (`components/seo/StructuredData.tsx` & `hooks/useSEO.ts`)
- **Current Status**:
  - `useSEO.ts`'s `createProductSEO` helper includes `priceValidUntil`, `sku`, `brand`.
  - `StructuredData.tsx` component supports basic fields.
- **Gap**:
  - **Merchant Center Compliance**: Missing `MerchantReturnPolicy` and `shippingDetails`. These are now required for rich merchant listings.
  - **Review Consistency**: `useSEO.ts` mocks `aggregateRating` (lines 261-268). `StructuredData.tsx` accepts it as a prop. Real data integration is needed.
- **Recommendation**: Update types and helpers to include the missing merchant fields and connect real review data.

### E-E-A-T & Authorship
- **Current Status**: `Article` schema exists but links to a simple string author or Organization.
- **Gap**: Missing `ProfilePage` schema for individual authors. Google emphasizes "Experience" and "Expertise" which requires identifiable author entities.
- **Recommendation**: Create a `ProfilePage` schema component for team members/authors.

## 3. Meta Tags & Content (`hooks/useSEO.ts`)

### Article Metadata
- **Current Status**: `useSEO` hook handles standard OpenGraph tags.
- **Gap**:
  - `article:published_time` and `article:modified_time` are defined in the `ArticleSEOData` interface but **not mapped** to the final `metadata` object in the `useSEO` hook (lines 90-107).
  - Missing `article:author` linking to a profile URL.
- **Recommendation**: Update `useSEO` hook to explicitly include these article-specific OpenGraph meta tags.

### Core Web Vitals (INP Focus)
- **Current Status**: `frontendOptimization.ts` (inferred from report) or general optimization.
- **Gap**: The shift from FID to INP (Interaction to Next Paint) requires auditing hydration strategies.
- **Recommendation**: Ensure `Ordered Hydration` or `Streaming` is used where possible to prevent main thread blocking.

## Summary of High-Priority Action Items

| Priority | Category | Task | Target File |
|----------|----------|------|-------------|
| **P0** | **Crawling** | Unblock `/api/` in `robots.ts` for Googlebot | `app/robots.ts` |
| **P0** | **Schema** | Add `MerchantReturnPolicy` & `shippingDetails` | `components/seo/StructuredData.tsx` |
| **P1** | **Meta Tags** | Fix `article:*` OG tag mapping | `hooks/useSEO.ts` |
| **P1** | **Sitemap** | Enable Image Sitemap extensions | `app/sitemap.ts` |
| **P2** | **E-E-A-T** | Implement `ProfilePage` schema | `components/seo/StructuredData.tsx` |

