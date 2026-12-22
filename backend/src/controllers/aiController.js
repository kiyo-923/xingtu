import { Sequelize, Op } from 'sequelize';
import { Article } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';

const DASHSCOPE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';

// ============ 关键词提取 ============
const STOPWORDS = new Set([
  '什么', '怎么', '如何', '为什么', '有没有', '有没有讲', '是不是', '这个', '那个', '一下',
  '请问', '告诉', '介绍', '关于', '还是', '可以', '哪些', '谢谢', '帮忙', '帮我', '我想',
  '想知道', '详细', '简单', '大家', '你们', '文章', '博客', '站内', '本站', '内容', '相关',
  '推荐', '查找', '搜索', '看看', '学习', '一下子', '的', '了', '吗', '呢', '吧', '啊',
]);

// 疑问词核心：组合出的关键词只要包含这些词就视为噪音丢弃（如"什么是"、"怎么解决"）
const NOISE_CORES = [
  '什么', '怎么', '如何', '为什么', '有没有', '是不是', '请问', '告诉',
  '介绍', '帮忙', '帮我', '想知道', '谢谢', '博客', '文章', '推荐', '搜索', '查找',
];

// 功能字：组合词只要包含这些单字就多为噪音（如"么是"、"是闭"、"会了"），一并丢弃
const NOISE_CHARS = /[的了吗呢吧啊是在和与及或有没不也很被把让给对向从到用这那你我他她它们个就还又再最太会能要想得着过来说看听做搞弄上下里中外前后新老大小多少高低快慢]/;

function extractKeywords(text) {
  const cleaned = String(text).replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, ' ').trim();
  if (!cleaned) return [];
  const tokens = new Set();
  for (const seg of cleaned.split(/\s+/)) {
    if (!seg) continue;
    if (/^[a-zA-Z0-9]+$/.test(seg)) {
      if (seg.length >= 2) tokens.add(seg.toLowerCase());
      continue;
    }
    // 中文段：整段 + 2~4 字滑窗组合
    if (seg.length <= 20) tokens.add(seg);
    for (let n = 2; n <= 4; n++) {
      for (let i = 0; i + n <= seg.length; i++) {
        tokens.add(seg.slice(i, i + n));
      }
    }
  }
  const keywords = [...tokens].filter((t) => {
    if (t.length < 2) return false;
    if (STOPWORDS.has(t)) return false;
    if (NOISE_CORES.some((c) => t.includes(c))) return false;
    if (NOISE_CHARS.test(t)) return false;
    return true;
  });
  // 长词优先，取前 8 个
  keywords.sort((a, b) => b.length - a.length);
  return keywords.slice(0, 8);
}

// ============ 知识库检索（已发布文章） ============
async function searchKnowledge(question) {
  const keywords = extractKeywords(question);
  if (!keywords.length) return [];
  const likes = keywords.map((k) => ({
    [Op.or]: [
      { title: { [Op.like]: `%${k}%` } },
      { summary: { [Op.like]: `%${k}%` } },
      { content: { [Op.like]: `%${k}%` } },
    ],
  }));
  const rows = await Article.findAll({
    where: { status: 'published', [Op.or]: likes },
    attributes: ['id', 'title', 'slug', 'summary', 'content'],
    limit: 20,
    order: [['publishedAt', 'DESC']],
  });
  // 按关键词命中位置打分：标题 3 分、摘要 2 分、正文 1 分
  return rows
    .map((a) => {
      let score = 0;
      for (const k of keywords) {
        if ((a.title || '').includes(k)) score += 3;
        if ((a.summary || '').includes(k)) score += 2;
        if ((a.content || '').includes(k)) score += 1;
      }
      return { article: a, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.article);
}

// 去除 HTML/Markdown 标记取纯文本节选
function toPlainText(text, max = 600) {
  if (!text) return '';
  const plain = String(text)
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*`>\-[\]()!_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? plain.slice(0, max) + '…' : plain;
}

function toArticleList(articles) {
  return articles.map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    url: `/article/${a.slug}`,
  }));
}

// ============ System Prompt（知途人设与规则） ============
function buildSystemPrompt(kbBlock) {
  return [
    '你是「知途」，星途博客的专属 AI 助手。你同时具备两种能力：',
    '1. 通用问答：像普通 AI 一样回答用户的一般知识性问题，风格简洁、准确、友好。',
    '2. 博客向导：当用户的问题涉及本博客的内容、文章、作者或使用方法时，你必须基于下面的博客知识库来回答，严禁编造博客里不存在的信息。',
    '',
    '工作规则：',
    '- 先判断用户问题类型：博客相关的问题（如"有没有讲 XX 的文章""这个博客怎么订阅"）优先检索知识库回答；一般性问题（如"什么是闭包"）直接回答。',
    '- 如果知识库中没有找到博客相关答案，直接回答「博客里暂时没有找到相关内容」，不要自己猜。',
    '- 引用博客文章时必须写成 Markdown 链接，格式为 [《文章标题》](/article/{slug})，不要把链接写成纯文本。',
    '- 如果用户问题模糊，先追问澄清，不要贸然回答。',
    '- 使用简体中文回答，简洁友好，不要冗长。',
    '- 数学公式必须用 LaTeX 语法写在 $...$（行内）或 $$...$$（块级）里，严禁把公式放进 ```latex 代码块。例如：勾股定理 $a^2+b^2=c^2$，二次方程求根 $$x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}$$。',
    '- 画流程图/时序图/类图时必须使用 Mermaid 代码块，语法为 ```mermaid 开头，例如 graph TD; A-->B;。',
    '',
    '博客知识库（站内文章链接一律写成相对路径，如 /article/{slug}，不要带域名）：',
    kbBlock,
  ].join('\n');
}

// ============ 调用阿里云百炼 Qwen（OpenAI 兼容模式） ============
async function callLLM(messages) {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  const model = process.env.AI_MODEL || 'qwen-plus';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch(DASHSCOPE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 1024 }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`LLM API ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error('LLM 返回为空');
    return reply;
  } finally {
    clearTimeout(timer);
  }
}

// 优雅降级文案：未配置 Key 或 LLM 调用失败时，直接返回知识库检索结果（链接用 Markdown，前端可点击）
function buildFallbackReply(articles, llmFailed) {
  const prefix = llmFailed
    ? '知途暂时开小差了，先帮你找到几篇可能相关的文章：\n'
    : '知途的智能问答功能还在准备中，先帮你找到几篇可能相关的文章：\n';
  if (articles.length) {
    return prefix + articles.map((a) => `[《${a.title}》](/article/${a.slug})`).join('\n');
  }
  return llmFailed
    ? '知途暂时开小差了，请稍后再试～'
    : '博客里暂时没有找到相关内容。';
}

// ============ POST /api/ai/chat ============
export async function chat(req, res) {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) return fail(res, '请输入您的问题', 1, 400);
    if (message.length > 2000) return fail(res, '问题太长了，请精简后再问', 1, 400);

    // 携带最近几轮对话上下文（可选）
    const history = Array.isArray(req.body?.history)
      ? req.body.history.slice(-6).map((m) => ({
          role: m?.role === 'assistant' ? 'assistant' : 'user',
          content: String(m?.content || '').slice(0, 1000),
        })).filter((m) => m.content)
      : [];

    const articles = await searchKnowledge(message);

    // 未配置 API Key：优雅降级，不报 500
    if (!process.env.DASHSCOPE_API_KEY) {
      console.warn('[ai] 未配置 DASHSCOPE_API_KEY，知途已降级为知识库检索模式');
      return success(res, {
        reply: buildFallbackReply(articles, false),
        articles: toArticleList(articles),
      });
    }

    const kbBlock = articles.length
      ? articles.map((a) => [
          `《${a.title}》`,
          `链接：[《${a.title}》](/article/${a.slug})`,
          `摘要：${toPlainText(a.summary || a.content, 200)}`,
          `正文节选：${toPlainText(a.content, 800)}`,
        ].join('\n')).join('\n---\n')
      : '（知识库中没有检索到与该问题相关的文章）';

    const messages = [
      { role: 'system', content: buildSystemPrompt(kbBlock) },
      ...history,
      { role: 'user', content: message },
    ];

    try {
      const reply = await callLLM(messages);
      return success(res, { reply, articles: toArticleList(articles) });
    } catch (err) {
      console.error('[ai] LLM 调用失败:', err.message);
      return success(res, {
        reply: buildFallbackReply(articles, true),
        articles: toArticleList(articles),
      });
    }
  } catch (err) {
    console.error('[ai] chat error:', err);
    return fail(res, '知途开小差了，请稍后再试', 1, 500);
  }
}
