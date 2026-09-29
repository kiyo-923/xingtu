import { Roadmap, RoadmapProgress, Article } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';

export async function list(req, res, next) {
  try {
    const roadmaps = await Roadmap.findAll({
      where: { status: 'published' },
      order: [['createdAt', 'DESC']],
    });
    success(res, roadmaps);
  } catch (err) { next(err); }
}

export async function detail(req, res, next) {
  try {
    const roadmap = await Roadmap.findByPk(req.params.id);
    if (!roadmap) return fail(res, '路线不存在', 404, 404);

    const nodes = roadmap.nodes || [];
    const articleIds = nodes.flatMap((n) => n.articleIds || []);
    const articles = await Article.findAll({
      where: { id: articleIds },
      attributes: ['id', 'title', 'slug', 'cover'],
    });
    const articleMap = Object.fromEntries(articles.map((a) => [a.id, a]));

    const enrichedNodes = nodes.map((n) => ({
      ...n,
      articles: (n.articleIds || []).map((id) => articleMap[id]).filter(Boolean),
    }));

    let progress = null;
    if (req.userId) {
      progress = await RoadmapProgress.findOne({
        where: { userId: req.userId, roadmapId: roadmap.id },
      });
    }

    success(res, { roadmap, nodes: enrichedNodes, progress });
  } catch (err) { next(err); }
}

export async function toggleProgress(req, res, next) {
  try {
    const { id } = req.params;
    const { nodeIndex, completed } = req.body;
    const [progress] = await RoadmapProgress.findOrCreate({
      where: { userId: req.user.id, roadmapId: id },
      defaults: { completedNodes: [] },
    });
    const set = new Set(progress.completedNodes || []);
    if (completed) set.add(nodeIndex); else set.delete(nodeIndex);
    progress.completedNodes = [...set];
    await progress.save();
    success(res, progress);
  } catch (err) { next(err); }
}

export async function create(req, res, next) {
  try {
    const roadmap = await Roadmap.create(req.body);
    success(res, roadmap, '创建成功');
  } catch (err) { next(err); }
}

export async function update(req, res, next) {
  try {
    const roadmap = await Roadmap.findByPk(req.params.id);
    if (!roadmap) return fail(res, '路线不存在', 404, 404);
    await roadmap.update(req.body);
    success(res, roadmap, '更新成功');
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    const roadmap = await Roadmap.findByPk(req.params.id);
    if (!roadmap) return fail(res, '路线不存在', 404, 404);
    await roadmap.destroy();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}