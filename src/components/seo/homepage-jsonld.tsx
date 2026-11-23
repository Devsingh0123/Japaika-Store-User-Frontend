import { publicEnv } from "@/lib/env";
import { siteConfig } from "@/lib/site";

/**
 * Homepage-only Schema.org Organization + WebSite (SearchAction) JSON-LD.
 * Helps search engines understand the Japaika storefront brand identity and site search.
 */
export function HomepageJsonLd() {
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.fullName,
    url: publicEnv.siteUrl,
    logo: `${publicEnv.siteUrl}${siteConfig.brandAssets.emblem}`,
    description: siteConfig.description,
    contactPoint: {
      "@type": "ContactPoint",
      email: siteConfig.supportEmail,
      contactType: "customer service",
      areaServed: "IN",
      availableLanguage: ["English", "Hindi"],
    },
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.fullName,
    url: publicEnv.siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${publicEnv.siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
    </>
  );
}
