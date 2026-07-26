/**
 * Centralized JSON-LD Structured Data Schemas for AavaStay SEO.
 * Standardizes Organization, SoftwareApplication, WebSite, and Login schemas.
 */

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  'name': 'AavaStay',
  'alternateName': 'Aavastay AI Student Hostel Software',
  'url': 'https://aavastay.com',
  'logo': 'https://aavastay.com/assets/logo.svg',
  'description': 'AI-powered private student hostel accommodation software that helps students find verified PGs and hostels easily.',
  'sameAs': [
    'https://twitter.com/aavastay',
    'https://www.linkedin.com/company/aavastay',
    'https://www.instagram.com/aavastay'
  ]
};

export const softwareApplicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  'name': 'AavaStay - AI Student Hostel Management Software & Verified PG Finder',
  'operatingSystem': 'Web, Android, iOS',
  'applicationCategory': 'BusinessApplication',
  'offers': {
    '@type': 'Offer',
    'price': '0',
    'priceCurrency': 'INR'
  },
  'description': 'AI-powered private student hostel accommodation software that helps students find verified PGs and hostels easily.',
  'featureList': [
    'AI Hostel Booking System',
    'Verified PG Finder',
    'Private Hostel Accommodation Management',
    'Digital QR Check-in/Check-out Security',
    'Automated Rent & Petty Cash Billing'
  ]
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  'name': 'AavaStay',
  'url': 'https://aavastay.com',
  'potentialAction': {
    '@type': 'SearchAction',
    'target': 'https://aavastay.com/?search={search_term_string}',
    'query-input': 'required name=search_term_string'
  }
};

export const getLoginPageSchema = (pageName, path) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  'name': pageName,
  'url': `https://aavastay.com${path}`,
  'description': 'Login to Aavastay - AI-powered private student hostel accommodation software that helps students find verified PGs and hostels easily.',
  'isPartOf': {
    '@type': 'WebSite',
    'name': 'AavaStay',
    'url': 'https://aavastay.com'
  }
});
