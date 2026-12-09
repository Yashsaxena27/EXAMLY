import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { openApiSpec } from './docs/openapi.js';
import { requestContext } from './middleware/requestContext.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { createCsrfProtection } from './middleware/csrf.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import examRoutes from './routes/examRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../../client/dist');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(requestContext);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

const isProduction = process.env.NODE_ENV === 'production';
const configuredOrigins = (
  process.env.CLIENT_URL || (isProduction ? '' : 'http://localhost:5173')
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (configuredOrigins.length > 0) {
  const allowedOriginSet = new Set(configuredOrigins);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || !allowedOriginSet.has(origin)) {
          return callback(null, false);
        }
        return callback(null, true);
      },
      credentials: true,
    })
  );
}

app.use('/api', apiLimiter);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());
app.use('/api', createCsrfProtection(configuredOrigins));

app.use('/api/health', healthRoutes);
app.get('/api/docs.json', (_req, res) => {
  res.status(200).json(openApiSpec);
});
app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: 'EXAMLY API Documentation',
  })
);
app.use('/api/auth', authRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', notFoundHandler);

const serveClientDisabled = process.env.SERVE_CLIENT === 'false';
const shouldServeClient =
  !serveClientDisabled &&
  (isProduction || process.env.SERVE_CLIENT === 'true') &&
  fs.existsSync(path.join(clientDistPath, 'index.html'));

if (shouldServeClient) {
  app.use(express.static(clientDistPath));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
