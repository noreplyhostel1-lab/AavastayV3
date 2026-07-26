import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useSeo } from './SeoContext';
import { pageKeywords } from './keywords';
import { organizationSchema, softwareApplicationSchema } from './schemas';

/**
 * Centralized SEO component for managing <head> content.
 *
 * @param {string} title - Page title (will be appended with site name)
 * @param {string} description - Meta description
 * @param {string} keywords - Comma-separated keywords
 * @param {string} ogTitle - Open Graph title
 * @param {string} ogDescription - Open Graph description
 * @param {string} ogImage - Open Graph image URL
 * @param {string} canonicalPath - Canonical URL path (e.g., "/aboutus")
 * @param {object|array} schema - JSON-LD structured data
 * @param {boolean} noindex - Whether to disallow indexing
 */
const Seo = ({
  title,
  description,
  keywords,
  ogTitle,
  ogDescription,
  ogImage,
  canonicalPath,
  schema,
  noindex = false
}) => {
  const seo = useSeo();

  // Build full title with site name suffix
  const fullTitle = title
    ? `${title} | ${seo.siteName}`
    : `${seo.siteName} | AI-Powered Private Student Hostel Software & Verified PG Finder`;

  const metaDescription = description || seo.defaultDescription;
  const metaKeywords = keywords || pageKeywords[canonicalPath || (typeof window !== 'undefined' ? window.location.pathname : '/')] || seo.defaultKeywords;
  const ogTitleValue = ogTitle || title || seo.siteName;
  const ogDescriptionValue = ogDescription || metaDescription;
  const ogImageValue = ogImage || seo.defaultImage;
  const canonicalUrl = canonicalPath
    ? `${seo.siteUrl}${canonicalPath}`
    : `${seo.siteUrl}${typeof window !== 'undefined' ? window.location.pathname : '/'}`;

  // Build robots meta
  const robotsContent = noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';

  // Determine schemas to render (default to Organization + SoftwareApplication if custom schema not provided)
  const schemasToRender = schema
    ? (Array.isArray(schema) ? schema : [schema])
    : [organizationSchema, softwareApplicationSchema];

  return (
    <Helmet>
      {/* Standard SEO */}
      <title>{fullTitle}</title>
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={metaKeywords} />
      <meta name="robots" content={robotsContent} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:site_name" content={seo.siteName} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={ogTitleValue} />
      <meta property="og:description" content={ogDescriptionValue} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImageValue} />
      <meta property="og:locale" content={seo.defaultLocale} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={ogTitleValue} />
      <meta name="twitter:description" content={ogDescriptionValue} />
      <meta name="twitter:image" content={ogImageValue} />

      {/* JSON-LD Structured Data */}
      {schemasToRender.map((s, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
        />
      ))}
    </Helmet>
  );
};

export default Seo;