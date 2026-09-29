import { User } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';

export async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) return fail(res, '请选择图片文件');

    const url = `/uploads/avatars/${req.file.filename}`;
    const user = await User.findByPk(req.user.id);
    if (!user) return fail(res, '用户不存在', 404, 404);
    user.avatar = url;
    await user.save();

    success(res, {
      id: user.id,
      username: user.username,
      nickname: user.nickname,
      avatar: user.avatar,
      email: user.email,
      role: user.role,
      bio: user.bio,
    }, '头像上传成功');
  } catch (err) { next(err); }
}
