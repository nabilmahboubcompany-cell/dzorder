// One row per integration attempt, whatever the integration is. Every writer
// goes through here so the unified log never misses a failure.
const clip = (value, max = 400) => String(value ?? "").trim().slice(0, max);

export async function logIntegration(db, data) {
  try {
    return await db.IntegrationLog.create({
      store_id: data.store_id,
      kind: data.kind,
      action: clip(data.action, 120),
      target: clip(data.target, 200),
      status: ["success", "failed", "skipped"].includes(data.status) ? data.status : "success",
      reason: clip(data.reason, 500),
      duration_ms: Math.max(0, Math.round(Number(data.duration_ms) || 0)),
      attempts: Math.max(1, Math.round(Number(data.attempts) || 1)),
      ref_id: clip(data.ref_id, 80),
      retryable: !!data.retryable,
      detail: clip(data.detail, 500),
    });
  } catch {
    // Logging must never break the operation it records.
    return null;
  }
}

export async function timed(db, data, run) {
  const started = Date.now();
  try {
    const result = await run();
    await logIntegration(db, { ...data, status: "success", duration_ms: Date.now() - started });
    return result;
  } catch (error) {
    await logIntegration(db, {
      ...data,
      status: "failed",
      reason: error?.message || String(error),
      duration_ms: Date.now() - started,
    });
    throw error;
  }
}