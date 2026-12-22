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

// 部署在 Nginx / Render 等反向代理之后：信任一层代理，
// 否则限流中间件拿到的都是代理 IP，全站会共用同一份限额
app.set('trust proxy', 1);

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
// CORS 白名单：同源请求无需 CORS，跨域只放行 CLIENT_URL（支持逗号分隔多个域名）
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const devOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];

if (process.env.NODE_ENV === 'production' && !allowedOrigins.length) {
  console.warn('⚠️ 未配置 CLIENT_URL，跨域请求将全部被拒绝（同源访问不受影响）');
}

app.use(cors({
  origin(origin, cb) {
    // 无 Origin 头（同源导航、服务端调用、curl）直接放行
    if (!origin) return cb(null, true);
    const allowed = process.env.NODE_ENV === 'production'
      ? allowedOrigins
      : [...allowedOrigins, ...devOrigins];
    cb(null, allowed.includes(origin));
  },
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

app.use('/api', routes);

// RSS 订阅源（必须在 SPA 回退之前）
app.get('/rss.xml', rssFeed);

// RSS 源的浏览器样式表（把 XML 渲染成可读的文章列表页）
const rssXslPath = path.join(__dirname, '../public/rss.xsl');
app.get('/rss.xsl', (req, res) => {
  // 与 /rss.xml 保持一致：去掉 CSP / nosniff，浏览器才能应用 XSLT
  res.removeHeader('Content-Security-Policy');
  res.removeHeader('X-Content-Type-Options');
  res.set('Content-Type', 'text/xml; charset=utf-8');
  res.sendFile(rssXslPath);
});

// SEO：sitemap 和 robots.txt（必须在 SPA 回退之前）
app.get('/sitemap.xml', sitemap);
app.get('/robots.txt', robots);

// 用户上传的文件（头像等）
fs.mkdirSync(uploadsPath, { recursive: true });
app.use('/uploads', express.static(uploadsPath, { maxAge: '7d' }));

// 生产环境：托管前端构建产物（dist），SPA 路由回退到 index.html
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/^(?!\/api|\/health|\/uploads|\/rss\.xml|\/rss\.xsl|\/sitemap\.xml|\/robots\.txt).*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;