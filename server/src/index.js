import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import {
  requireAccessCode,
  verifyAccessCodeHandler,
  logoutHandler,
  sessionStatusHandler,
} from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import {
  authRateLimiter,
  generateRateLimiter,
} from './middleware/rateLimiter.js';
import draftRoutes from './routes/draftRoutes.js';
import generateRoutes from './routes/generateRoutes.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(helmet());
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'smartcomm-ai-server' });
});

app.post('/api/auth/verify', authRateLimiter, verifyAccessCodeHandler);
app.post('/api/auth/logout', logoutHandler);
app.get('/api/auth/status', sessionStatusHandler);

app.use('/api/generate', requireAccessCode, generateRateLimiter, generateRoutes);
app.use('/api/drafts', requireAccessCode, draftRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`SmartComm AI server running on http://localhost:${PORT}`);
});
