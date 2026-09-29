import path from 'path';
import fs from 'fs';
import { Media } from '../models/index.js';
import { success, fail, paginate } from '../utils/helpers.js';

const UPLOAD_DIR = path.resolve('uploads/media');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// 上传媒体文件（复用 multer upload 中间件，已用 diskStorage 存到 /uploads/media）
export async function upload(req, res, next) {
  try {
    if (!req.file) return fail(res, '请选择文件', 400, 400);

    const url = `/uploads/media/${req.file.filename}`;
    const mimeType = req.file.mimetype || '';
    const type = mimeType.startsWith('image/') ? 'image'
      : mimeType.startsWith('video/') ? 'video'
      : mimeType.startsWith('audio/') ? 'audio'
      : 'file';

    const media = await Media.create({
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType,
      size: req.file.size,
      url,
      type,
      userId: req.user.id,
    });

    success(res, media, '上传成功');
  } catch (err) { next(err); }
}

// 媒体列表（当前用户）
export async function list(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { type } = req.query;
    const where = { userId: req.user.id };
    if (type) where.type = type;

    const { rows, count } = await Media.findAndCountAll({
      where, order: [['createdAt', 'DESC']], offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 删除媒体文件
export async function remove(req, res, next) {
  try {
    const media = await Media.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!media) return fail(res, '文件不存在', 404, 404);

    // 删除磁盘文件
    const filePath = path.join(process.cwd(), media.url.replace(/^\//, ''));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await media.destroy();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}
