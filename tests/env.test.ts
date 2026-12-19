import { describe, expect, it } from "vitest";
import {
  getAppUrl,
  getAuthSecret,
  getMongoUri,
  resolveAppEnv,
  shouldUseSecureCookie,
} from "@/lib/env";

describe("Environment mode & dev/prod key resolution", () => {
  const sampleEnv = {
    APP_ENV: "dev",
    NODE_ENV: "development",
    DEV_MONGODB_URI: "mongodb://localhost:27017/ajaia-dev",
    PROD_MONGODB_URI: "mongodb+srv://prod-cluster/ajaia-prod",
    DEV_AUTH_SECRET: "dev-secret-123",
    PROD_AUTH_SECRET: "prod-secret-super-strong-456",
    NEXT_PUBLIC_DEV_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_PROD_APP_URL: "https://ajaia-docs.vercel.app",
  };

  it("uses DEV_* keys when APP_ENV=dev", () => {
    expect(resolveAppEnv(sampleEnv)).toBe("dev");
    expect(getMongoUri(sampleEnv)).toBe("mongodb://localhost:27017/ajaia-dev");
    expect(getAuthSecret(sampleEnv)).toBe("dev-secret-123");
    expect(getAppUrl(sampleEnv)).toBe("http://localhost:3000");
    expect(shouldUseSecureCookie(sampleEnv)).toBe(false);
  });

  it("switches to PROD_* keys when APP_ENV=prod", () => {
    const prodEnv = { ...sampleEnv, APP_ENV: "prod" };
    expect(resolveAppEnv(prodEnv)).toBe("prod");
    expect(getMongoUri(prodEnv)).toBe("mongodb+srv://prod-cluster/ajaia-prod");
    expect(getAuthSecret(prodEnv)).toBe("prod-secret-super-strong-456");
    expect(getAppUrl(prodEnv)).toBe("https://ajaia-docs.vercel.app");
  });

  it("defaults to prod when APP_ENV is unset and NODE_ENV=production", () => {
    const vercelEnv = {
      NODE_ENV: "production",
      PROD_MONGODB_URI: "mongodb+srv://prod-cluster/ajaia-prod",
      PROD_AUTH_SECRET: "prod-secret-super-strong-456",
      NEXT_PUBLIC_PROD_APP_URL: "https://ajaia-docs.vercel.app",
    };
    expect(resolveAppEnv(vercelEnv)).toBe("prod");
    expect(getMongoUri(vercelEnv)).toBe("mongodb+srv://prod-cluster/ajaia-prod");
    expect(shouldUseSecureCookie(vercelEnv)).toBe(true);
  });

  it("falls back to base MONGODB_URI / AUTH_SECRET when prefixed keys are omitted", () => {
    const fallbackEnv = {
      APP_ENV: "prod",
      NODE_ENV: "production",
      MONGODB_URI: "mongodb+srv://fallback-cluster/ajaia",
      AUTH_SECRET: "fallback-secret-strong-enough",
    };
    expect(getMongoUri(fallbackEnv)).toBe("mongodb+srv://fallback-cluster/ajaia");
    expect(getAuthSecret(fallbackEnv)).toBe("fallback-secret-strong-enough");
  });

  it("throws descriptive errors on invalid APP_ENV or missing URI", () => {
    expect(() => resolveAppEnv({ APP_ENV: "staging" })).toThrow(
      'Invalid APP_ENV="staging"'
    );
    expect(() => getMongoUri({ APP_ENV: "prod" })).toThrow("PROD_MONGODB_URI");
  });
});
