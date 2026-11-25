import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(currentDir, "..", "src");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const basePath = path.join(srcRoot, specifier.slice(2));
      const candidates = [
        basePath,
        `${basePath}.ts`,
        `${basePath}.tsx`,
        path.join(basePath, "index.ts"),
      ];

      for (const candidate of candidates) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return {
            url: pathToFileURL(candidate).href,
            shortCircuit: true,
          };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const { apiRequest, ApiClientError, buildQueryString, isApiClientError } =
  await import("@/lib/api/client");

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("buildQueryString", () => {
  it("serializes defined values cleanly and omits empty or nullish params", () => {
    const query = buildQueryString({
      page: 1,
      minPrice: 0,
      featured: true,
      inStock: false,
      search: "",
      q: undefined,
      categoryId: null,
      sort: "newest",
    });

    assert.equal(
      query,
      "?page=1&minPrice=0&featured=true&inStock=false&sort=newest"
    );
    assert.equal(buildQueryString({}), "");
  });
});

describe("apiRequest", () => {
  it("sends credentials: include and unwraps ApiSuccessResponse data", async () => {
    let seenUrl = "";
    let seenInit = null;

    globalThis.fetch = async (url, init) => {
      seenUrl = String(url);
      seenInit = init;
      return jsonResponse(200, {
        success: true,
        message: "ok",
        data: { items: ["gemstones"] },
      });
    };

    const data = await apiRequest("/categories", {
      params: { includeEmpty: true },
    });

    assert.equal(seenUrl, "http://localhost:5000/api/v1/categories?includeEmpty=true");
    assert.equal(seenInit?.credentials, "include");
    assert.deepEqual(data, { items: ["gemstones"] });
  });

  it("normalizes structured backend errors into ApiClientError", async () => {
    globalThis.fetch = async () =>
      jsonResponse(400, {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid email format",
          details: [{ field: "email", message: "Invalid email" }],
        },
      });

    await assert.rejects(
      () => apiRequest("/auth/request-otp", { method: "POST", body: { email: "bad" } }),
      (error) => {
        assert.equal(isApiClientError(error), true);
        assert.ok(error instanceof ApiClientError);
        assert.equal(error.status, 400);
        assert.equal(error.code, "VALIDATION_ERROR");
        assert.equal(error.message, "Invalid email format");
        assert.equal(error.details.length, 1);
        return true;
      }
    );
  });

  it("uses a single-flight POST /auth/refresh across concurrent 401 responses", async () => {
    let refreshCount = 0;
    let refreshed = false;

    globalThis.fetch = async (url) => {
      const target = String(url);
      if (target.endsWith("/auth/refresh")) {
        refreshCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 15));
        refreshed = true;
        return jsonResponse(200, {
          success: true,
          message: "Session refreshed.",
          data: {
            user: {
              id: "user-1",
              email: "buyer@japaika.com",
              fullName: "Ananya",
              phone: null,
              isEmailVerified: true,
              status: "active",
              lastLoginAt: null,
              createdAt: null,
            },
          },
        });
      }

      if (!refreshed) {
        return jsonResponse(401, {
          success: false,
          error: { code: "UNAUTHORIZED", message: "Token expired" },
        });
      }

      return jsonResponse(200, {
        success: true,
        message: "ok",
        data: { endpoint: target },
      });
    };

    const [first, second] = await Promise.all([
      apiRequest("/auth/me"),
      apiRequest("/orders"),
    ]);

    assert.equal(refreshCount, 1);
    assert.deepEqual(first, { endpoint: "http://localhost:5000/api/v1/auth/me" });
    assert.deepEqual(second, { endpoint: "http://localhost:5000/api/v1/orders" });
  });

  it("never calls /auth/refresh on HTTP 403 ACCOUNT_SUSPENDED", async () => {
    let refreshCalled = false;

    globalThis.fetch = async (url) => {
      if (String(url).endsWith("/auth/refresh")) {
        refreshCalled = true;
      }
      return jsonResponse(403, {
        success: false,
        error: {
          code: "ACCOUNT_SUSPENDED",
          message: "Customer account is suspended.",
        },
      });
    };

    await assert.rejects(
      () => apiRequest("/auth/me"),
      (error) => {
        assert.equal(isApiClientError(error), true);
        assert.equal(error.status, 403);
        assert.equal(error.code, "ACCOUNT_SUSPENDED");
        return true;
      }
    );

    assert.equal(refreshCalled, false);
  });

  it("never loops /auth/refresh on auth endpoints like /auth/verify-otp or /auth/refresh", async () => {
    let callCount = 0;

    globalThis.fetch = async () => {
      callCount += 1;
      return jsonResponse(401, {
        success: false,
        error: {
          code: "INVALID_OTP",
          message: "Invalid OTP",
          details: [{ remainingAttempts: 2 }],
        },
      });
    };

    await assert.rejects(
      () =>
        apiRequest("/auth/verify-otp", {
          method: "POST",
          body: { email: "buyer@japaika.com", otp: "000000" },
        }),
      (error) => {
        assert.equal(isApiClientError(error), true);
        assert.equal(error.status, 401);
        assert.equal(error.code, "INVALID_OTP");
        return true;
      }
    );

    assert.equal(callCount, 1);
  });
});
