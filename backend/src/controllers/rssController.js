import { Article, User, Category } from '../models/index.js';

function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cdata(s = '') {
  // 闭合转义，避免内容中出现 ]]>
  return `<![CDATA[${String(s).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

export async function rssFeed(req, res) {
  const origin = `${req.protocol}://${req.get('host')}`;

  const articles = await Article.findAll({
    where: { status: 'published' },
    include: [
      { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'email'] },
      { model: Category, as: 'category', attributes: ['id', 'name'] },
    ],
    order: [['publishedAt', 'DESC']],
    limit: 20,
  });

  const items = articles.map((a) => {
    const link = `${origin}/article/${a.slug}`;
    const authorName = a.author?.nickname || a.author?.username || '星途';
    const lines = [
      '    <item>',
      `      <title>${cdata(a.title)}</title>`,
      `      <link>${esc(link)}</link>`,
      `      <guid isPermaLink="true">${esc(link)}</guid>`,
      `      <pubDate>${(a.publishedAt || a.createdAt).toUTCString()}</pubDate>`,
    ];
    if (a.author?.email) lines.push(`      <author>${esc(a.author.email)} (${esc(authorName)})</author>`);
    if (a.category?.name) lines.push(`      <category>${cdata(a.category.name)}</category>`);
    if (a.summary) lines.push(`      <description>${cdata(a.summary)}</description>`);
    lines.push('    </item>');
    return lines.join('\n');
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>星途 · 学习博客</title>
    <link>${esc(origin)}</link>
    <atom:link href="${esc(`${origin}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <description>一个以学习为主题的博客，记录笔记、分享方法、构建你的学习闭环。</description>
    <language>zh-cn</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  res.set('Content-Type', 'application/rss+xml; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=600');
  res.send(xml);
}
