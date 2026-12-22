import { ArticleNote, Article } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';

const MAX_LENGTH = 5000;

function cleanContent(content) {
  return typeof content === 'string' ? content.trim().slice(0, MAX_LENGTH) : '';
}

// 当前文章下我的笔记
export async function listByArticle(req, res, next) {
  try {
    const notes = await ArticleNote.findAll({
      where: { userId: req.user.id, articleId: req.params.articleId },
      order: [['createdAt', 'DESC']],
    });
    success(res, notes);
  } catch (err) { next(err); }
}

// 个人中心：我的全部笔记
export async function myList(req, res, next) {
  try {
    const notes = await ArticleNote.findAll({
      where: { userId: req.user.id },
      include: [{
        model: Article,
        as: 'article',
        attributes: ['id', 'title', 'slug', 'cover'],
      }],
      order: [['updatedAt', 'DESC']],
    });
    success(res, notes);
  } catch (err) { next(err); }
}

export async function create(req, res, next) {
  try {
    const content = cleanContent(req.body.content);
    if (!content) return fail(res, '笔记内容不能为空');

    const article = await Article.findByPk(req.params.articleId, { attributes: ['id'] });
    if (!article) return fail(res, '文章不存在', 404, 404);

    const note = await ArticleNote.create({
      userId: req.user.id,
      articleId: article.id,
      content,
    });
    success(res, note, '笔记已保存');
  } catch (err) { next(err); }
}

export async function update(req, res, next) {
  try {
    const note = await ArticleNote.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!note) return fail(res, '笔记不存在', 404, 404);

    const content = cleanContent(req.body.content);
    if (!content) return fail(res, '笔记内容不能为空');

    note.content = content;
    await note.save();
    success(res, note, '笔记已更新');
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    const note = await ArticleNote.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!note) return fail(res, '笔记不存在', 404, 404);
    await note.destroy();
    success(res, null, '笔记已删除');
  } catch (err) { next(err); }
}
