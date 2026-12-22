import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadRoot = process.env.UPLOADS_PATH || path.join(__dirname, '../../uploads');
const avatarDir = path.join(uploadRoot, 'avatars');
const mediaDir = path.join(uploadRoot, 'media');

fs.mkdirSync(avatarDir, { recursive: true });
fs.mkdirSync(mediaDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarDir),
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || '.jpg').toLowerCase();
    const name = `avatar_${req.user.id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  },
});

// 头像允许的扩展名：不含 svg，避免同源直出带脚本的矢量图
const allowed = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp']);

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowed.has(ext)) {
    return cb(new Error('仅支持 JPG/PNG/GIF/WEBP 格式图片'));
  }
  cb(null, true);
}

export const avatarUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
}).single('avatar');

// 媒体文件上传（图片/文档/视频/音频）
const mediaAllowed = new Set([
  // 图片（不含 svg：同源直出可执行脚本）
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp',
  // 文档
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.md',
  // 压缩包
  '.zip', '.rar', '.7z', '.gz',
  // 视频
  '.mp4', '.webm', '.mov', '.avi',
  // 音频
  '.mp3', '.wav', '.ogg', '.flac',
]);

function mediaFileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!mediaAllowed.has(ext)) {
    return cb(new Error(`不支持的文件类型: ${ext}`));
  }
  cb(null, true);
}

const mediaStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, mediaDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    const name = `media_${req.user.id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  },
});

export const mediaUpload = multer({
  storage: mediaStorage,
  fileFilter: mediaFileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
}).single('file');

export { uploadRoot };
