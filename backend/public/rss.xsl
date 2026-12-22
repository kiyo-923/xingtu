<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:atom="http://www.w3.org/2005/Atom">
  <xsl:output method="html" encoding="UTF-8" indent="yes" doctype-public="-//W3C//DTD HTML 4.01//EN"/>

  <xsl:template match="/">
    <html lang="zh-CN">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title>
          <xsl:value-of select="rss/channel/title"/> · RSS 订阅
        </title>
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            font-family: "Microsoft YaHei", "微软雅黑", -apple-system, "Segoe UI", sans-serif;
            background: #F4F8FB;
            color: #0B4F6C;
            line-height: 1.65;
          }
          .hero {
            background: #0B2230;
            color: #fff;
            padding: 44px 20px 38px;
          }
          .hero-inner { max-width: 880px; margin: 0 auto; }
          .eyebrow {
            font-size: 12px;
            font-weight: 700;
            color: #E9A23B;
            letter-spacing: 2px;
            text-transform: uppercase;
            margin: 0 0 10px;
          }
          .hero h1 {
            font-family: "Noto Serif SC", "Songti SC", serif;
            font-size: 34px;
            margin: 0 0 12px;
            letter-spacing: 1px;
          }
          .hero p { color: #BBD3DE; margin: 0; max-width: 640px; }
          .wrap { max-width: 880px; margin: 0 auto; padding: 28px 20px 60px; }
          .hint {
            background: #fff;
            border: 1px solid #E3EEF4;
            border-left: 3px solid #E9A23B;
            border-radius: 6px;
            padding: 14px 16px;
            color: #6C7F8B;
            font-size: 13px;
            margin-bottom: 22px;
          }
          .hint code {
            background: #F4F8FB;
            color: #0B4F6C;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 12px;
          }
          .items { list-style: none; padding: 0; margin: 0; }
          .item {
            background: #fff;
            border: 1px solid #E3EEF4;
            border-radius: 8px;
            padding: 20px 22px;
            margin-bottom: 14px;
            transition: border-color .15s, box-shadow .15s;
          }
          .item:hover {
            border-color: #1C7293;
            box-shadow: 0 4px 18px rgba(11, 79, 108, .08);
          }
          .item h2 {
            margin: 0 0 6px;
            font-size: 18px;
            font-family: "Noto Serif SC", "Songti SC", serif;
          }
          .item h2 a {
            color: #0B4F6C;
            text-decoration: none;
          }
          .item h2 a:hover { color: #1C7293; }
          .meta {
            font-size: 12px;
            color: #8FA5B1;
            margin-bottom: 8px;
          }
          .meta span { margin-right: 14px; }
          .meta .cat {
            display: inline-block;
            background: #F4E8D0;
            color: #9A6A14;
            padding: 1px 8px;
            border-radius: 10px;
            font-size: 11px;
          }
          .desc { color: #4A606E; font-size: 13px; margin: 0; }
          .footer {
            max-width: 880px;
            margin: 0 auto;
            padding: 0 20px 30px;
            color: #8FA5B1;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <header class="hero">
          <div class="hero-inner">
            <p class="eyebrow">RSS Feed</p>
            <h1><xsl:value-of select="rss/channel/title"/></h1>
            <p><xsl:value-of select="rss/channel/description"/></p>
          </div>
        </header>

        <main class="wrap">
          <div class="hint">
            这是站点的 RSS 订阅源，共 <xsl:value-of select="count(rss/channel/item)"/> 篇最新文章。
            可把地址 <code><xsl:value-of select="rss/channel/link"/>rss.xml</code> 复制到 RSS 阅读器（Feedbro、Feedly、Inoreader 等）中订阅。
          </div>

          <ul class="items">
            <xsl:for-each select="rss/channel/item">
              <li class="item">
                <h2>
                  <a>
                    <xsl:attribute name="href">
                      <xsl:value-of select="link"/>
                    </xsl:attribute>
                    <xsl:attribute name="target">_blank</xsl:attribute>
                    <xsl:attribute name="rel">noopener noreferrer</xsl:attribute>
                    <xsl:value-of select="title"/>
                  </a>
                </h2>
                <div class="meta">
                  <span><xsl:value-of select="pubDate"/></span>
                  <xsl:if test="author"><span><xsl:value-of select="author"/></span></xsl:if>
                  <xsl:if test="category"><span class="cat"><xsl:value-of select="category"/></span></xsl:if>
                </div>
                <p class="desc">
                  <xsl:value-of select="description" disable-output-escaping="yes"/>
                </p>
              </li>
            </xsl:for-each>
          </ul>
        </main>

        <footer class="footer">
          <xsl:value-of select="rss/channel/title"/> · 以输出倒逼输入的学习型博客系统
        </footer>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
