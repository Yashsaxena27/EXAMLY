import AuditLog, { AUDIT_EVENT_TYPES, AUDIT_OUTCOMES } from '../models/AuditLog.js';

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'jwt',
  'cookie',
  'cookies',
  'authorization',
  'secret',
  'mongodb_uri',
  'mongodburi',
  'correctoptionindex',
  'explanation',
  'examly_token',
  'examly_csrf',
  'x-csrf-token',
]);

function sanitizeMetadataValue(value, depth = 0) {
  if (depth > 2) return '[truncated]';
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') {
    return value.slice(0, 200);
  }
  if (Array.isArray(value)) {
    return value.slice(0, 10).map((item) => sanitizeMetadataValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value).slice(0, 15)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        continue;
      }
      clean[k] = sanitizeMetadataValue(v, depth + 1);
    }
    return clean;
  }
  return String(value).slice(0, 100);
}

/**
 * Append an immutable audit event.
 * Failure strategy: Fail-open with structured fallback stderr logging so an audit
 * persistence outage never flips a completed sensitive operation into a false failure
 * while still alerting operators with correlation metadata.
 */
export async function recordAuditEvent({
  actorId = null,
  eventType,
  action,
  resourceType,
  resourceId = null,
  outcome = 'success',
  requestId = 'system',
  metadata = {},
} = {}) {
  if (!AUDIT_EVENT_TYPES.includes(eventType)) {
    throw new Error(`Unsupported audit eventType: ${eventType}`);
  }
  if (!AUDIT_OUTCOMES.includes(outcome)) {
    throw new Error(`Unsupported audit outcome: ${outcome}`);
  }

  const safeMetadata = sanitizeMetadataValue(metadata) || {};

  try {
    const entry = await AuditLog.create({
      actorId: actorId || null,
      eventType,
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : null,
      outcome,
      requestId: String(requestId || 'system').slice(0, 100),
      timestamp: new Date(),
      metadata: safeMetadata,
    });
    return { persisted: true, id: String(entry._id) };
  } catch (error) {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'audit_log_write_failed',
        eventType,
        action,
        resourceType,
        outcome,
        requestId: String(requestId || 'system'),
        errorName: error.name || 'Error',
        errorMessage: error.message || 'Unknown audit persistence failure',
      })
    );
    return { persisted: false, id: null };
  }
}

export async function queryAuditLogs({
  page = 1,
  limit = 25,
  eventType,
  action,
  outcome,
  from,
  to,
} = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 25));

  const filter = {};

  if (typeof eventType === 'string' && AUDIT_EVENT_TYPES.includes(eventType.trim())) {
    filter.eventType = eventType.trim();
  }
  if (typeof outcome === 'string' && AUDIT_OUTCOMES.includes(outcome.trim())) {
    filter.outcome = outcome.trim();
  }
  if (typeof action === 'string' && action.trim()) {
    const escaped = action
      .trim()
      .slice(0, 100)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.action = { $regex: escaped, $options: 'i' };
  }

  if (from || to) {
    const range = {};
    if (from) {
      const fromDate = new Date(from);
      if (!Number.isNaN(fromDate.getTime())) {
        range.$gte = fromDate;
      }
    }
    if (to) {
      const toDate = new Date(to);
      if (!Number.isNaN(toDate.getTime())) {
        range.$lte = toDate;
      }
    }
    if (Object.keys(range).length > 0) {
      filter.timestamp = range;
    }
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ timestamp: -1, _id: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate('actorId', 'name email role')
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}
