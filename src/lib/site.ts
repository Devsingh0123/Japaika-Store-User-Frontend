export interface SocialLinkItem {
  id: string;
  name: string;
  ariaLabel: string;
  iconSrc: string;
  href: string | null;
}

export interface CorporatePolicyItem {
  id: string;
  label: string;
  href: string | null;
}

export interface AppDownloadItem {
  id: string;
  store: string;
  eyebrow: string;
  label: string;
  iconSrc: string;
  href: string | null;
}

export interface ComingSoonFeatureInfo {
  id: string;
  title: string;
  description: string;
  iconSrc?: string;
  darkBadgeIcon?: boolean;
}

export const siteConfig = {
  name: "Japaika",
  fullName: "Japaika Store",
  tagline: "Curated Gemstones, Rudraksha & Sacred Craft",
  description:
    "Curated gemstones, Rudraksha, bracelets, Yantras, and spiritual essentials presented with transparent regional pricing and ethical cultural guidance.",
  ethicalDisclaimer:
    "Traditional spiritual and astrological significance is shared for cultural and personal guidance only and does not represent medical, legal, or guaranteed outcome claims.",
  supportEmail: "support@japaika.com",
  supportHours: "Mon – Sat, 10:00 AM – 7:00 PM IST",
  whatsappHref: null as string | null,
  brandAssets: {
    emblem: "/japaikaLogo.svg",
    wordmark: "/japaikaName.svg",
    footerBg: "/footer-bg.webp",
    whatsappIcon: "/brandLogos/whatsapp.svg",
  },
  socialLinks: [
    {
      id: "instagram",
      name: "Instagram",
      ariaLabel: "Follow Japaika on Instagram",
      iconSrc: "/brandLogos/instagram.svg",
      href: null,
    },
    {
      id: "facebook",
      name: "Facebook",
      ariaLabel: "Follow Japaika on Facebook",
      iconSrc: "/brandLogos/facebook.svg",
      href: null,
    },
    {
      id: "x",
      name: "X",
      ariaLabel: "Follow Japaika on X",
      iconSrc: "/brandLogos/x.svg",
      href: null,
    },
    {
      id: "linkedin",
      name: "LinkedIn",
      ariaLabel: "Follow Japaika on LinkedIn",
      iconSrc: "/brandLogos/linkedin-badge.svg",
      href: null,
    },
  ] satisfies SocialLinkItem[],
  footerCorporateLinks: [
    { id: "privacy-policy", label: "Privacy Policy", href: null },
    { id: "terms-and-conditions", label: "Terms & Conditions", href: null },
    { id: "shipping-policy", label: "Shipping Policy", href: null },
    {
      id: "return-and-refund-policy",
      label: "Return & Refund Policy",
      href: null,
    },
    { id: "ethical-disclaimer", label: "Ethical Disclaimer", href: null },
  ] satisfies CorporatePolicyItem[],
  appDownloadLinks: [
    {
      id: "app-store",
      store: "App Store",
      eyebrow: "Download on the",
      label: "App Store",
      iconSrc: "/brandLogos/apple.svg",
      href: null,
    },
    {
      id: "google-play",
      store: "Google Play",
      eyebrow: "Get it on",
      label: "Google Play",
      iconSrc: "/brandLogos/google-play.svg",
      href: null,
    },
  ] satisfies AppDownloadItem[],
} as const;

export function buildComingSoonHref(featureId: string): string {
  return `/coming-soon?feature=${encodeURIComponent(featureId)}`;
}

export function getComingSoonFeature(
  rawFeature?: string | string[] | null
): ComingSoonFeatureInfo {
  const featureId = Array.isArray(rawFeature)
    ? rawFeature[0]?.trim().toLowerCase() ?? ""
    : rawFeature?.trim().toLowerCase() ?? "";

  const matchedPolicy = siteConfig.footerCorporateLinks.find(
    (item) => item.id === featureId
  );
  if (matchedPolicy) {
    return {
      id: matchedPolicy.id,
      title: matchedPolicy.label,
      description:
        "This policy page is launching soon. Shop with confidence—every order is backed by transparent pricing and personal support.",
    };
  }

  const matchedSocial = siteConfig.socialLinks.find(
    (item) => item.id === featureId
  );
  if (matchedSocial) {
    return {
      id: matchedSocial.id,
      title: `Japaika on ${matchedSocial.name}`,
      description: `Our official ${matchedSocial.name} community is launching soon. Explore our curated storefront or connect with us anytime.`,
      iconSrc: matchedSocial.iconSrc,
    };
  }

  if (featureId === "whatsapp") {
    return {
      id: "whatsapp",
      title: "WhatsApp Support",
      description:
        "Direct WhatsApp concierge support is launching soon. Until then, explore our curated storefront or write to our team anytime.",
      iconSrc: siteConfig.brandAssets.whatsappIcon,
    };
  }

  const matchedApp = siteConfig.appDownloadLinks.find(
    (item) => item.id === featureId
  );
  if (matchedApp) {
    return {
      id: matchedApp.id,
      title: `Japaika on ${matchedApp.store}`,
      description: `Our ${matchedApp.store} app is arriving soon. Enjoy Japaika's complete curated collection right here in your browser.`,
      iconSrc: matchedApp.iconSrc,
      darkBadgeIcon: matchedApp.id === "app-store",
    };
  }

  return {
    id: "general",
    title: "Something Sacred Is on Its Way",
    description:
      "We're putting the finishing touches on this experience. Explore our curated gemstones, Rudraksha, and sacred craft today.",
  };
}
