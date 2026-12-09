import crypto from 'node:crypto';

const SAFE_REQUEST_ID_RE = /^[a-zA-Z0-9._-]{8,64}$/;

export function requestContext(req, res, next) {
  const incoming = req.get('x-request-id');
  const requestId =
    typeof incoming === 'string' && SAFE_REQUEST_ID_RE.test(incoming.trim())
      ? incoming.trim()
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  const startedAt = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    const durationMs = Date.now() - startedAt;
    console.log(
      JSON.stringify({
        level: res.statusCode >= 500 ? 'error' : 'info',
        event: 'http_request',
        requestId,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        statusCode: res.statusCode,
        durationMs,
        actorId: req.user?._id ? String(req.user._id) : null,
      })
    );
  });

  next();
}
