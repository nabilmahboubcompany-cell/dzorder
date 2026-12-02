/**
 * Server-side database access module.
 *
 * Uses @neondatabase/serverless with the HTTP driver (fetch-based).
 * This module must NEVER be imported by browser code.
 *
 * Connection string comes from NEON_DATABASE_URL env var
 * (server-side only, never VITE_ prefixed).
 */

import { neon } from "@neondatabase/serverless";

let _sql = null;

export function getDb() {
  if (_sql) return _sql;
  const url = process.env.NEON_DATABASE_URL;
  if (!url) {
    throw new Error("NEON_DATABASE_URL is not configured. Set it via wrangler secret or .dev.vars.");
  }
  _sql = neon(url);
  return _sql;
}

export function resetDb() {
  _sql = null;
}