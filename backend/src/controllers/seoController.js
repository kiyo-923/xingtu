import { Article, Category, Tag } from '../models/index.js';
import { Op } from 'sequelize';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// robots.txt
export function robots(req, res) {
  res.type('text/plain');
  res.send(`User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/auth
Disallow: /api/media
Disallow: /api/articles/trash
Disallow: /api/articles/drafts

Sitemap: ${BASE_URL}/sitemap.xml
`);
}

// sitemap.xml
export async function sitemap(req, res, next) {
  try {
    const urls = [];

    // 静态页面
    const staticPaths = ['/', '/articles', '/categories', '/tags', '/resources', '/roadmaps', '/archive', '/about'];
    const now = new Date().toISOString();
    for (const p of staticPaths) {
      urls.push({ loc: `${BASE_URL}${p}`, lastmod: now, changefreq: 'daily', priority: p === '/' ? '1.0' : '0.8' });
    }

    // 文章
    const articles = await Article.findAll({
      where: { status: 'published' },
      attributes: ['slug', 'publishedAt', 'updatedAt'],
      order: [['publishedAt', 'DESC']],
    });
    for (const a of articles) {
      urls.push({
        loc: `${BASE_URL}/article/${a.slug}`,
        lastmod: (a.updatedAt || a.publishedAt).toISOString(),
        changefreq: 'weekly',
        priority: '0.6',
      });
    }

    // 分类
    const cats = await Category.findAll({ attributes: ['slug', 'updatedAt'] });
    for (const c of cats) {
      urls.push({ loc: `${BASE_URL}/category/${c.slug}`, lastmod: c.updatedAt.toISOString(), changefreq: 'weekly', priority: '0.5' });
    }

    // 标签
    const tags = await Tag.findAll({ attributes: ['slug', 'updatedAt'] });
    for (const t of tags) {
      urls.push({ loc: `${BASE_URL}/tags/${t.slug}`, lastmod: t.updatedAt.toISOString(), changefreq: 'weekly', priority: '0.4' });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

    res.type('application/xml');
    res.send(xml);
  } catch (err) { next(err); }
}
