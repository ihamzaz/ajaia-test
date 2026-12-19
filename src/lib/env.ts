export type AppEnvMode = "dev" | "prod";

type EnvSource = Record<string, string | undefined>;

let hasWarnedMissingSecret = false;

export function resolveAppEnv(env: EnvSource = process.env): AppEnvMode {
  const raw = env.APP_ENV?.trim().toLowerCase();

  if (!raw) {
    return env.NODE_ENV === "production" ? "prod" : "dev";
  }

  if (raw === "dev" || raw === "development") {
    return "dev";
  }

  if (raw === "prod" || raw === "production") {
    return "prod";
  }

  throw new Error(
    `Invalid APP_ENV="${env.APP_ENV}". Expected "dev" or "prod".`
  );
}

export function getMongoUri(env: EnvSource = process.env): string {
  const mode = resolveAppEnv(env);
  const uri =
    mode === "prod"
      ? env.PROD_MONGODB_URI?.trim() || env.MONGODB_URI?.trim()
      : env.DEV_MONGODB_URI?.trim() || env.MONGODB_URI?.trim();

  if (!uri) {
    const expectedKey =
      mode === "prod" ? "PROD_MONGODB_URI" : "DEV_MONGODB_URI";
    throw new Error(
      `Missing MongoDB connection string for "${mode}" mode. Set ${expectedKey} (or MONGODB_URI) in .env / Vercel Environment Variables.`
    );
  }

  return uri;
}

export function getAuthSecret(env: EnvSource = process.env): string {
  const mode = resolveAppEnv(env);
  const secret =
    mode === "prod"
      ? env.PROD_AUTH_SECRET?.trim() || env.AUTH_SECRET?.trim()
      : env.DEV_AUTH_SECRET?.trim() || env.AUTH_SECRET?.trim();

  if (secret) {
    return secret;
  }

  if (mode === "prod" && env.NODE_ENV === "production") {
    throw new Error(
      'Missing AUTH_SECRET for "prod" mode. Set PROD_AUTH_SECRET (or AUTH_SECRET).'
    );
  }

  if (!hasWarnedMissingSecret) {
    hasWarnedMissingSecret = true;
    console.warn(
      `[ajaia-docs] No auth secret configured for "${mode}" mode; using dev fallback secret.`
    );
  }

  return "ajaia-docs-dev-fallback-secret-change-in-production";
}

export function getAppUrl(env: EnvSource = process.env): string {
  const mode = resolveAppEnv(env);
  const url =
    mode === "prod"
      ? env.NEXT_PUBLIC_PROD_APP_URL?.trim() || env.NEXT_PUBLIC_APP_URL?.trim()
      : env.NEXT_PUBLIC_DEV_APP_URL?.trim() || env.NEXT_PUBLIC_APP_URL?.trim();

  return url || "http://localhost:3000";
}

export function shouldUseSecureCookie(env: EnvSource = process.env): boolean {
  if (env.NODE_ENV !== "production") return false;
  const url = getAppUrl(env);
  return !url.startsWith("http://localhost") && !url.startsWith("http://127.0.0.1");
}
