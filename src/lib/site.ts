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
  tagline: "Authentic Gemstones, Rudraksha & Sacred Craft",
  description:
    "Discover lab-certified natural gemstones, authentic Rudraksha, Yantras, bracelets, and traditional ritual essentials—presented with transparent origin details and ethical guidance.",
  announcement:
    "Lab-Certified Natural Gemstones & Sacred Craft — Insured Delivery Across India",
  ethicalDisclaimer:
    "Traditional spiritual and astrological significance is shared for cultural and personal guidance only and does not represent medical, legal, or guaranteed outcome claims.",
  supportEmail: "care@japaika.com",
  supportHours: "Mon – Sat, 10:00 AM – 7:00 PM IST",
  brandAssets: {
    emblem: "/japaikaLogo.svg",
    wordmark: "/japaikaName.svg",
  },
  socialLinks: [
    {
      name: "Instagram",
      ariaLabel: "Follow Japaika on Instagram",
      href: "https://instagram.com",
      iconSrc: "/brandLogos/instagram.svg",
    },
    {
      name: "Facebook",
      ariaLabel: "Follow Japaika on Facebook",
      href: "https://facebook.com",
      iconSrc: "/brandLogos/facebook.svg",
    },
    {
      name: "WhatsApp",
      ariaLabel: "Connect with Japaika on WhatsApp",
      href: "https://whatsapp.com",
      iconSrc: "/brandLogos/whatsapp.svg",
    },
    {
      name: "X",
      ariaLabel: "Follow Japaika on X",
      href: "https://x.com",
      iconSrc: "/brandLogos/x.svg",
    },
    {
      name: "LinkedIn",
      ariaLabel: "Follow Japaika on LinkedIn",
      href: "https://linkedin.com",
      iconSrc: "/brandLogos/linkedin-badge.svg",
    },
  ] satisfies SocialLinkItem[],
  trustPillars: [
    "Independent Lab Certification",
    "Transparent Origin & Weight",
    "Insured Tamper-Proof Dispatch",
  ],
  footerCareLinks: [
    { label: "Authenticity & Certification", href: "/authenticity" },
    { label: "Shipping & Delivery", href: "/shipping-policy" },
    { label: "Returns & Refunds", href: "/return-policy" },
    { label: "Track Your Order", href: "/orders" },
    { label: "Contact Support", href: "/contact" },
  ] satisfies NavLinkItem[],
  footerLegalLinks: [
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms of Use", href: "/terms" },
    { label: "Ethical Disclaimer", href: "/disclaimer" },
  ] satisfies NavLinkItem[],
} as const;
