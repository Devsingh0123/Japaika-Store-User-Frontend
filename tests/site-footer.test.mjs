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

describe("siteConfig footer assets and navigation structure", () => {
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

  it("defines Corporate policy items and Download App stores", () => {
    const policyLabels = siteConfig.footerCorporateLinks.map((item) => item.label);
    assert.deepEqual(policyLabels, [
      "Privacy Policy",
      "Terms & Conditions",
      "Shipping Policy",
      "Return & Refund Policy",
      "Ethical Disclaimer",
    ]);

    const appLabels = siteConfig.appDownloadLinks.map((item) => item.label);
    assert.deepEqual(appLabels, ["App Store", "Google Play"]);
  });

  it("maps unavailable features accurately to /coming-soon metadata", () => {
    assert.equal(
      buildComingSoonHref("app-store"),
      "/coming-soon?feature=app-store"
    );

    const privacy = getComingSoonFeature("privacy-policy");
    assert.equal(privacy.title, "Privacy Policy");
    assert.ok(privacy.description.length > 0);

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
