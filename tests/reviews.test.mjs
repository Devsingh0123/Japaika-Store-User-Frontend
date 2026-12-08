import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const { ApiClientError } = await import("@/lib/api/axios");
const {
  MAX_REVIEW_IMAGE_SIZE_BYTES,
  buildReviewRequestBody,
  formatReviewDate,
  getReviewStatusMeta,
  parseReviewError,
  validateReviewForm,
  validateReviewImageFiles,
} = await import("@/lib/api/reviews.api");
const {
  buildCatalogHref,
  parseCatalogSearchParams,
} = await import("@/lib/catalog-query");

describe("Review image file & form validation", () => {
  it("validates device image MIME types, 5 MB limit, and combined 5-photo cap", () => {
    const validFiles = [
      { name: "unboxing.jpg", type: "image/jpeg", size: 512_000 },
      { name: "closeup.webp", type: "image/webp", size: 1_024_000 },
      { name: "cert.png", type: "image/png", size: 256_000 },
      { name: "detail.avif", type: "image/avif", size: 128_000 },
    ];
    assert.equal(validateReviewImageFiles(validFiles, 1), null);

    assert.match(
      validateReviewImageFiles(validFiles, 2) ?? "",
      /up to 5 photos/i
    );
    assert.match(
      validateReviewImageFiles(
        [{ name: "doc.pdf", type: "application/pdf", size: 1024 }],
        0
      ) ?? "",
      /JPEG, PNG, WebP, or AVIF/i
    );
    assert.match(
      validateReviewImageFiles(
        [
          {
            name: "huge.jpg",
            type: "image/jpeg",
            size: MAX_REVIEW_IMAGE_SIZE_BYTES + 1,
          },
        ],
        0
      ) ?? "",
      /5 MB/i
    );
  });

  it("validates review fields without external URLs and rejects invalid inputs", () => {
    const valid = validateReviewForm({
      rating: 5,
      title: "  Radiant piece  ",
      comment: "  Arrived safely with certificate and velvet pouch.  ",
      files: [{ name: "box.jpg", type: "image/jpeg", size: 2048 }],
    });
    assert.deepEqual(valid.fieldErrors, {});
    assert.deepEqual(valid.payload, {
      rating: 5,
      title: "Radiant piece",
      comment: "Arrived safely with certificate and velvet pouch.",
    });

    const bad = validateReviewForm({
      rating: 0,
      title: "A".repeat(151),
      comment: "Too short",
      files: [{ name: "bad.gif", type: "image/gif", size: 1024 }],
    });
    assert.equal(bad.payload, null);
    assert.ok(bad.fieldErrors.rating);
    assert.ok(bad.fieldErrors.title);
    assert.ok(bad.fieldErrors.comment);
    assert.ok(bad.fieldErrors.images);
  });

  it("builds JSON when no files are uploaded and multipart FormData with payload + images when files exist", async () => {
    const payload = {
      rating: 5,
      title: "Genuine Rudraksha",
      comment: "Carefully packed and authentic quality.",
    };

    const jsonBody = buildReviewRequestBody(payload, []);
    assert.equal(jsonBody, payload);

    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "photo.jpg", {
      type: "image/jpeg",
    });
    const formBody = buildReviewRequestBody(payload, [file]);
    assert.ok(formBody instanceof FormData);
    assert.equal(formBody.get("payload"), JSON.stringify(payload));
    const uploadedFiles = formBody.getAll("images");
    assert.equal(uploadedFiles.length, 1);
    assert.equal(uploadedFiles[0].name, "photo.jpg");
  });
});

describe("Review errors, status metadata & date formatting", () => {
  it("maps review and upload API error codes into friendly customer messages", () => {
    assert.match(
      parseReviewError(
        new ApiClientError({
          status: 403,
          code: "REVIEW_NOT_ELIGIBLE",
          message: "Raw backend error",
        })
      ),
      /delivered order/i
    );
    assert.match(
      parseReviewError(
        new ApiClientError({
          status: 409,
          code: "REVIEW_ALREADY_EXISTS",
          message: "Duplicate",
        })
      ),
      /already submitted/i
    );
    assert.match(
      parseReviewError(
        new ApiClientError({
          status: 400,
          code: "INVALID_IMAGE_FILE",
          message: "Uploaded image file size must not exceed 5MB.",
        })
      ),
      /5MB/i
    );
    assert.match(
      parseReviewError(
        new ApiClientError({
          status: 502,
          code: "IMAGE_UPLOAD_FAILED",
          message: "Cloudinary error",
        })
      ),
      /upload your review photos/i
    );
    assert.match(
      parseReviewError(
        new ApiClientError({
          status: 503,
          code: "MEDIA_STORAGE_NOT_CONFIGURED",
          message: "Missing env",
        })
      ),
      /without photos/i
    );
    assert.match(
      parseReviewError(
        new ApiClientError({
          status: 0,
          code: "NETWORK_ERROR",
          message: "Network Error",
          isNetworkError: true,
        })
      ),
      /check your connection/i
    );
  });

  it("formats moderation statuses and UTC dates consistently", () => {
    assert.deepEqual(getReviewStatusMeta("approved"), {
      label: "Approved",
      variant: "success",
    });
    assert.deepEqual(getReviewStatusMeta("pending"), {
      label: "Pending Review",
      variant: "warning",
    });
    assert.deepEqual(getReviewStatusMeta("rejected"), {
      label: "Not Published",
      variant: "destructive",
    });
    assert.equal(formatReviewDate("2026-12-08T06:00:00.000Z"), "8 Dec 2026");
    assert.equal(formatReviewDate(null), "");
  });
});

describe("Catalog sort=rating support", () => {
  it("parses and builds catalog hrefs with sort=rating", () => {
    const parsed = parseCatalogSearchParams({ sort: "rating", page: "2" });
    assert.equal(parsed.sort, "rating");
    assert.equal(parsed.page, 2);

    const href = buildCatalogHref("/in/products", parsed, {});
    assert.equal(href, "/in/products?sort=rating&page=2");
  });
});
