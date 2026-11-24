export interface NavLinkItem {
  label: string;
  href: string;
}

export interface SocialLinkItem {
  name: string;
  ariaLabel: string;
  href: string;
  iconSrc: string;
}

export const siteConfig = {
  name: "Japaika",
  fullName: "Japaika Store",
  tagline: "Curated Gemstones, Rudraksha & Sacred Craft",
  description:
    "Explore Japaika's curated collection of gemstones, Rudraksha, bracelets, Yantras, and traditional spiritual essentials—presented with clear product details, transparent GST-inclusive pricing, and ethical guidance.",
  announcement:
    "Curated Gemstones, Rudraksha & Spiritual Essentials — Transparent GST-Inclusive Pricing",
  ethicalDisclaimer:
    "Traditional spiritual and astrological significance is shared for cultural and personal guidance only and does not represent medical, legal, or guaranteed outcome claims.",
  supportEmail: "care@japaika.com",
  supportHours: "Mon – Sat, 10:00 AM – 7:00 PM IST",
  brandAssets: {
    emblem: "/japaikaLogo.svg",
    wordmark: "/japaikaName.svg",
  },
  socialLinks: [] as SocialLinkItem[],
  footerCareLinks: [
    { label: "The Japaika Standard", href: "/#japaika-standard" },
    { label: "Browse Collections", href: "/#collections" },
    { label: "Featured Collection", href: "/#featured-collection" },
    { label: "Email Support", href: "mailto:care@japaika.com" },
  ] satisfies NavLinkItem[],
  footerLegalLinks: [
    { label: "Ethical Disclaimer", href: "/#ethical-disclaimer" },
  ] satisfies NavLinkItem[],
} as const;
