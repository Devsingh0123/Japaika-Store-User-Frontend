import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  buildComingSoonHref,
  getComingSoonFeature,
  siteConfig,
} from "../src/lib/site.ts";

const publicDir = path.resolve(import.meta.dirname, "../public");

function resolvePublicAssetPath(publicUrl) {
  return path.join(publicDir, publicUrl.replace(/^\//, ""));
}

describe("siteConfig footer assets and Coming Soon channels", () => {
  it("uses official customer support email and keeps required brandLogos assets on disk", () => {
    assert.equal(siteConfig.supportEmail, "support@japaika.com");
    assert.ok(existsSync(resolvePublicAssetPath(siteConfig.brandAssets.footerBg)));
    assert.ok(existsSync(resolvePublicAssetPath(siteConfig.brandAssets.whatsappIcon)));

    for (const social of siteConfig.socialLinks) {
      assert.ok(
        existsSync(resolvePublicAssetPath(social.iconSrc)),
        `Missing social icon asset: ${social.iconSrc}`
      );
    }

    for (const appLink of siteConfig.appDownloadLinks) {
      assert.ok(
        existsSync(resolvePublicAssetPath(appLink.iconSrc)),
        `Missing app badge icon asset: ${appLink.iconSrc}`
      );
    }
  });

  it("defines Download App stores without hardcoded legal pages", () => {
    assert.equal("footerCorporateLinks" in siteConfig, false);
    const appLabels = siteConfig.appDownloadLinks.map((item) => item.label);
    assert.deepEqual(appLabels, ["App Store", "Google Play"]);
  });

  it("configures official WhatsApp, Facebook, and canonical LinkedIn URLs", () => {
    assert.ok(siteConfig.whatsappHref);
    const waUrl = new URL(siteConfig.whatsappHref);
    assert.equal(waUrl.origin + waUrl.pathname, "https://wa.me/919485628238");
    assert.equal(
      waUrl.searchParams.get("text"),
      "Namaste Japaika! I would like to connect regarding Vedic astrology readings and guidance."
    );

    const byId = Object.fromEntries(
      siteConfig.socialLinks.map((social) => [social.id, social.href])
    );
    assert.equal(
      byId.facebook,
      "https://www.facebook.com/profile.php?id=61597119579147"
    );
    assert.equal(
      byId.linkedin,
      "https://www.linkedin.com/company/veltex-services-private-limited-japaika/"
    );
  });

  it("maps unlaunched social, support, and app channels to /coming-soon metadata", () => {
    assert.equal(
      buildComingSoonHref("app-store"),
      "/coming-soon?feature=app-store"
    );

    const apple = getComingSoonFeature("app-store");
    assert.equal(apple.title, "Japaika on App Store");
    assert.equal(apple.darkBadgeIcon, true);
    assert.equal(apple.iconSrc, "/brandLogos/apple.svg");

    const whatsapp = getComingSoonFeature("whatsapp");
    assert.equal(whatsapp.title, "WhatsApp Support");
    assert.equal(whatsapp.iconSrc, "/brandLogos/whatsapp.svg");

    const instagram = getComingSoonFeature("instagram");
    assert.equal(instagram.title, "Japaika on Instagram");

    const fallback = getComingSoonFeature("unknown-feature");
    assert.equal(fallback.title, "Something Sacred Is on Its Way");
  });
});
