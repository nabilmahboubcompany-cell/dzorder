/**
 * Base44 SDK client - transitional compatibility layer.
 *
 * During the decoupling process, this file provides a compatibility layer
 * that wraps Base44 SDK calls with explicit error handling. Once all
 * components are migrated, this file will be replaced with a pure PostgreSQL
 * client and the @base44/sdk dependency will be removed.
 *
 * IMPORTANT: This is a transitional layer only. Do not add new dependencies.
 */

import { createClient } from "@base44/sdk";
import { getAppParams } from "@/lib/app-params";

const { appId, token, functionsVersion, appBaseUrl } = getAppParams();

// Create the Base44 client for transitional compatibility
export const base44 = createClient({
  appId,
  token: token ?? undefined,
  functionsVersion,
  serverUrl: "",
  appBaseUrl,
});

/**
 * Explicit error for unsupported operations during migration.
 * Use this when a Base44 operation has not yet been migrated.
 */
export class MigrationError extends Error {
  constructor(operation, message) {
    super(message || `Operation '${operation}' has not been migrated yet. Check the 13-phase plan for status.`);
    this.name = "MigrationError";
    this.operation = operation;
  }
}

/**
 * Guard function to check if a Base44 operation is supported.
 * Returns an error if the operation is not yet migrated.
 */
export function assertSupported(operation) {
  const unsupported = [
    "auth.me",
    "auth.register",
    "auth.verifyOtp",
    "auth.resendOtp",
    "auth.loginWithProvider",
    "auth.redirectToLogin",
    "auth.hasToken",
    "auth.setToken",
    "auth.logout",
  ];
  if (unsupported.includes(operation)) {
    throw new MigrationError(
      operation,
      `Base44 operation '${operation}' has been migrated to Neon PostgreSQL. Use the equivalent from @/auth/postgresClient instead.`
    );
  }
}