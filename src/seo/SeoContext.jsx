import React, { createContext, useContext } from 'react';

// Global SEO defaults - reflecting Aavastay AI private student hostel positioning
export const initialSeoState = {
  siteName: 'AavaStay',
  siteUrl: 'https://aavastay.com',
  defaultDescription: 'AavaStay is an AI-powered private student hostel accommodation software that helps students find verified PGs and hostels easily.',
  defaultImage: 'https://aavastay.com/assets/aavastay.webp',
  defaultKeywords: 'student hostel management software, verified PG finder, private hostel accommodation, AI hostel booking system, AavaStay, student PG accommodation',
  defaultLocale: 'en_IN'
};

export const SeoContext = createContext(initialSeoState);

export const useSeo = () => {
  const seo = useContext(SeoContext);
  return seo;
};

export const SeoProvider = ({ children }) => {
  return (
    <SeoContext.Provider value={initialSeoState}>
      {children}
    </SeoContext.Provider>
  );
};