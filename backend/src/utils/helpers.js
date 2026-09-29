import jwt from 'jsonwebtoken';
import slugify from 'slugify';

export function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export function makeSlug(text) {
  return slugify(text, { lower: true, strict: true }) +
    '-' + Date.now().toString(36);
}

export function calcReadingTime(content) {
  const words = content.replace(/<[^>]+>/g, '').length;
  return Math.max(1, Math.ceil(words / 400));
}

export function success(res, data = null, message = 'ok') {
  return res.json({ code: 0, message, data });
}

export function fail(res, message = 'error', code = 1, status = 400) {
  return res.status(status).json({ code, message });
}

export function paginate(query) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(query.pageSize) || 10));
  return { page, pageSize, offset: (page - 1) * pageSize, limit: pageSize };
}