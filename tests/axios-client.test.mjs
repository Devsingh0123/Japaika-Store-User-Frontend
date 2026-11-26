import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { AxiosError } from "axios";
import "./register-ts.mjs";

const {
  apiClient,
  apiGet,
  apiPost,
  ApiClientError,
  buildQueryString,
  isApiClientError,
} = await import("@/lib/api/axios");

const originalAdapter = apiClient.defaults.adapter;

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
});

function makeSuccessResponse(config, data, status = 200) {
  return {
    data: {
      success: true,
      message: "ok",
      data,
    },
    status,
    statusText: "OK",
    headers: { "content-type": "application/json" },
    config,
  };
}

function makeErrorReject(config, status, errorBody) {
  const response = {
    data: {
      success: false,
      error: errorBody,
    },
    status,
    statusText: "Error",
    headers: { "content-type": "application/json" },
    config,
  };
  return Promise.reject(
    new AxiosError(
      errorBody.message || `HTTP ${status}`,
      "ERR_BAD_REQUEST",
      config,
      null,
      response
    )
  );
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

describe("centralized Axios client", () => {
  it("configures withCredentials: true and unwraps ApiSuccessResponse data", async () => {
    let seenConfig = null;

    apiClient.defaults.adapter = async (config) => {
      seenConfig = config;
      return makeSuccessResponse(config, { items: ["gemstones"] });
    };

    const data = await apiGet("/categories", {
      params: { includeEmpty: true },
      skipAuthRefresh: true,
    });

    assert.equal(seenConfig?.withCredentials, true);
    assert.equal(seenConfig?.url, "/categories");
    assert.deepEqual(seenConfig?.params, { includeEmpty: true });
    assert.deepEqual(data, { items: ["gemstones"] });
  });

  it("normalizes structured backend errors into ApiClientError", async () => {
    apiClient.defaults.adapter = (config) =>
      makeErrorReject(config, 400, {
        code: "VALIDATION_ERROR",
        message: "Invalid email format",
        details: [{ field: "email", message: "Invalid email" }],
      });

    await assert.rejects(
      () => apiPost("/auth/request-otp", { email: "bad" }),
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

    apiClient.defaults.adapter = async (config) => {
      const target = String(config.url ?? "");
      if (target.endsWith("/auth/refresh")) {
        refreshCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 15));
        refreshed = true;
        return makeSuccessResponse(config, {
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
        });
      }

      if (!refreshed) {
        return makeErrorReject(config, 401, {
          code: "UNAUTHORIZED",
          message: "Token expired",
        });
      }

      return makeSuccessResponse(config, { endpoint: target });
    };

    const [first, second] = await Promise.all([
      apiGet("/auth/me"),
      apiGet("/orders"),
    ]);

    assert.equal(refreshCount, 1);
    assert.deepEqual(first, { endpoint: "/auth/me" });
    assert.deepEqual(second, { endpoint: "/orders" });
  });

  it("never calls /auth/refresh on HTTP 403 ACCOUNT_SUSPENDED", async () => {
    let refreshCalled = false;

    apiClient.defaults.adapter = (config) => {
      if (String(config.url ?? "").endsWith("/auth/refresh")) {
        refreshCalled = true;
      }
      return makeErrorReject(config, 403, {
        code: "ACCOUNT_SUSPENDED",
        message: "Customer account is suspended.",
      });
    };

    await assert.rejects(
      () => apiGet("/auth/me"),
      (error) => {
        assert.equal(isApiClientError(error), true);
        assert.equal(error.status, 403);
        assert.equal(error.code, "ACCOUNT_SUSPENDED");
        return true;
      }
    );

    assert.equal(refreshCalled, false);
  });

  it("never loops /auth/refresh on auth-entry paths or when skipAuthRefresh is true", async () => {
    let callCount = 0;

    apiClient.defaults.adapter = (config) => {
      callCount += 1;
      return makeErrorReject(config, 401, {
        code: "INVALID_OTP",
        message: "Invalid OTP",
        details: [{ remainingAttempts: 2 }],
      });
    };

    await assert.rejects(
      () =>
        apiPost("/auth/verify-otp", {
          email: "buyer@japaika.com",
          otp: "000000",
        }),
      (error) => {
        assert.equal(isApiClientError(error), true);
        assert.equal(error.status, 401);
        assert.equal(error.code, "INVALID_OTP");
        return true;
      }
    );

    await assert.rejects(
      () => apiGet("/products", { skipAuthRefresh: true }),
      (error) => isApiClientError(error) && error.status === 401
    );

    assert.equal(callCount, 2);
  });
});
