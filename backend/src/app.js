import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middlewares/error.js';
import { rssFeed } from './controllers/rssController.js';
import { sitemap, robots } from './controllers/seoController.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, '../../dist');
const uploadsPath = process.env.UPLOADS_PATH || path.join(__dirname, '../uploads');

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
      fontSrc: ["'self'", 'https://cdn.jsdelivr.net', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
    },
  },
}));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

app.use('/api', routes);

// RSS 订阅源（必须在 SPA 回退之前）
app.get('/rss.xml', rssFeed);

// SEO：sitemap 和 robots.txt（必须在 SPA 回退之前）
app.get('/sitemap.xml', sitemap);
app.get('/robots.txt', robots);

// 用户上传的文件（头像等）
fs.mkdirSync(uploadsPath, { recursive: true });
app.use('/uploads', express.static(uploadsPath, { maxAge: '7d' }));

// 生产环境：托管前端构建产物（dist），SPA 路由回退到 index.html
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/^(?!\/api|\/health|\/uploads|\/rss\.xml|\/sitemap\.xml|\/robots\.txt).*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;