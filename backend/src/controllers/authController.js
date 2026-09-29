import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { User } from '../models/index.js';
import { generateToken, success, fail } from '../utils/helpers.js';

export async function register(req, res, next) {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return fail(res, '参数不完整');
    if (password.length < 6) return fail(res, '密码至少 6 位');

    const exists = await User.findOne({
      where: { [Op.or]: [{ username }, { email }] },
    });
    if (exists) return fail(res, '用户名或邮箱已存在');

    // 随机分配一个默认头像
    const defaultAvatars = [
      '/avatars/cat.svg', '/avatars/dog.svg', '/avatars/panda.svg',
      '/avatars/rabbit.svg', '/avatars/frog.svg', '/avatars/penguin.svg',
      '/avatars/bear.svg',
    ];
    const randomAvatar = defaultAvatars[Math.floor(Math.random() * defaultAvatars.length)];

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username, email, password: hash, nickname: username,
      avatar: randomAvatar,
    });
    const token = generateToken(user);
    success(res, {
      token,
      user: { id: user.id, username: user.username, email: user.email, role: user.role, avatar: user.avatar },
    }, '注册成功');
  } catch (err) { next(err); }
}

export async function login(req, res, next) {
  try {
    const { account, password } = req.body;
    const user = await User.findOne({
      where: { [Op.or]: [{ username: account }, { email: account }] },
    });
    if (!user || !user.password) return fail(res, '账号或密码错误');
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return fail(res, '账号或密码错误');
    if (user.status === 'banned') return fail(res, '账号已被封禁');

    user.lastLoginAt = new Date();
    await user.save();
    const token = generateToken(user);
    success(res, {
      token,
      user: {
        id: user.id, username: user.username, nickname: user.nickname,
        avatar: user.avatar, email: user.email, role: user.role,
      },
    }, '登录成功');
  } catch (err) { next(err); }
}

export async function me(req, res, next) {
  try {
    success(res, req.user);
  } catch (err) { next(err); }
}

export async function updateProfile(req, res, next) {
  try {
    const { nickname, bio, avatar } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return fail(res, '用户不存在', 404, 404);
    if (nickname !== undefined) user.nickname = nickname;
    if (bio !== undefined) user.bio = bio;
    if (avatar !== undefined) user.avatar = avatar;
    await user.save();
    success(res, {
      id: user.id, username: user.username, nickname: user.nickname,
      avatar: user.avatar, email: user.email, role: user.role, bio: user.bio,
    }, '更新成功');
  } catch (err) { next(err); }
}