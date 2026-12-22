import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { User, LoginLog } from '../models/index.js';
import { generateToken, success, fail } from '../utils/helpers.js';
import { generateCode, verifyCode } from '../utils/verificationCode.js';
import { sendVerificationEmail } from '../utils/email.js';
import { sendPhoneVerifyCode, checkPhoneVerifyCode } from '../utils/sms.js';
import { extractIp, extractLocation } from '../utils/network.js';

// 发送邮箱验证码
export async function sendCode(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) return fail(res, '请输入邮箱');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, '邮箱格式不正确');
    const exists = await User.findOne({ where: { email } });
    if (exists) return fail(res, '该邮箱已被注册');
    const code = generateCode(email);
    const result = await sendVerificationEmail(email, code);
    if (result.dev) {
      return success(res, { dev: true, code }, `开发模式：验证码 ${code}`);
    }
    success(res, {}, '验证码已发送至邮箱，5 分钟内有效');
  } catch (err) { next(err); }
}

export async function register(req, res, next) {
  try {
    const { username, email, password, code } = req.body;
    if (!username || !email || !password || !code) return fail(res, '参数不完整');
    if (password.length < 6) return fail(res, '密码至少 6 位');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, '邮箱格式不正确');

    const check = verifyCode(email, code);
    if (!check.ok) return fail(res, check.message);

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
      avatar: randomAvatar, emailVerified: true,
    });

    await LoginLog.create({
      userId: user.id,
      ip: extractIp(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 500),
      location: extractLocation(req),
      status: 'success',
      message: '注册并登录',
    });

    const token = generateToken(user);
    success(res, {
      token,
      user: {
        id: user.id, username: user.username, nickname: user.nickname,
        email: user.email, role: user.role, avatar: user.avatar,
        preferences: user.preferences,
      },
    }, '注册成功');
  } catch (err) { next(err); }
}

export async function login(req, res, next) {
  try {
    const { account, password } = req.body;
    const user = await User.findOne({
      where: { [Op.or]: [{ username: account }, { email: account }] },
    });
    if (!user || !user.password) {
      return fail(res, '账号或密码错误');
    }
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      await LoginLog.create({
        userId: user.id,
        ip: extractIp(req),
        userAgent: (req.headers['user-agent'] || '').slice(0, 500),
        location: extractLocation(req),
        status: 'failed',
        message: '密码错误',
      });
      return fail(res, '账号或密码错误');
    }
    if (user.status === 'banned') return fail(res, '账号已被封禁');

    user.lastLoginAt = new Date();
    await user.save();

    await LoginLog.create({
      userId: user.id,
      ip: extractIp(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 500),
      location: extractLocation(req),
      status: 'success',
      message: '登录成功',
    });
    const token = generateToken(user);
    success(res, {
      token,
      user: {
        id: user.id, username: user.username, nickname: user.nickname,
        avatar: user.avatar, email: user.email, role: user.role,
        bio: user.bio, phone: user.phone, preferences: user.preferences,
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
      phone: user.phone, preferences: user.preferences,
    }, '更新成功');
  } catch (err) { next(err); }
}

// 隐私设置（账号安全）
const PRIVACY_DEFAULTS = {
  publicProfile: true,
  showCollections: false,
  showLikes: false,
  showNotes: false,
  showFollows: false,
};

export async function updatePrivacy(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return fail(res, '用户不存在', 404, 404);

    const privacy = { ...PRIVACY_DEFAULTS, ...(user.preferences?.privacy || {}) };
    for (const key of Object.keys(PRIVACY_DEFAULTS)) {
      if (typeof req.body[key] === 'boolean') privacy[key] = req.body[key];
    }

    user.preferences = { ...(user.preferences || {}), privacy };
    await user.save();
    success(res, user.preferences, '隐私设置已保存');
  } catch (err) { next(err); }
}

// 修改密码
export async function changePassword(req, res, next) {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) return fail(res, '请输入原密码和新密码');
    if (newPassword.length < 6) return fail(res, '新密码至少 6 位');

    const user = await User.findByPk(req.user.id);
    if (!user || !user.password) return fail(res, '用户不存在', 404, 404);
    const ok = await bcrypt.compare(oldPassword, user.password);
    if (!ok) return fail(res, '原密码错误');

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    success(res, {}, '密码修改成功');
  } catch (err) { next(err); }
}

// 发送新邮箱验证码（修改登录邮箱）
export async function sendEmailCode(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) return fail(res, '请输入邮箱');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, '邮箱格式不正确');
    if (email === req.user.email) return fail(res, '新邮箱与当前邮箱相同');

    const occupied = await User.findOne({ where: { email, id: { [Op.ne]: req.user.id } } });
    if (occupied) return fail(res, '该邮箱已被其他账号使用');

    const code = generateCode(email);
    const result = await sendVerificationEmail(email, code);
    if (result.dev) {
      return success(res, { dev: true, code }, `开发模式：验证码 ${code}`);
    }
    success(res, {}, '验证码已发送至邮箱，5 分钟内有效');
  } catch (err) { next(err); }
}

// 修改登录邮箱（需校验新邮箱验证码）
export async function updateEmail(req, res, next) {
  try {
    const { email, code } = req.body;
    if (!email) return fail(res, '请输入新邮箱');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, '邮箱格式不正确');
    if (!code) return fail(res, '请输入邮箱验证码');
    if (email === req.user.email) return fail(res, '新邮箱与当前邮箱相同');

    const check = verifyCode(email, code);
    if (!check.ok) return fail(res, check.message);

    const occupied = await User.findOne({ where: { email, id: { [Op.ne]: req.user.id } } });
    if (occupied) return fail(res, '该邮箱已被其他账号使用');

    const user = await User.findByPk(req.user.id);
    if (!user) return fail(res, '用户不存在', 404, 404);
    user.email = email;
    user.emailVerified = true;
    await user.save();

    success(res, { email: user.email }, '邮箱修改成功，下次可用新邮箱登录');
  } catch (err) { next(err); }
}

// 发送手机号绑定验证码（阿里云号码认证服务短信认证）
export async function sendPhoneCode(req, res, next) {
  try {
    const { phone } = req.body;
    if (!phone) return fail(res, '请输入手机号');
    if (!/^1[3-9]\d{9}$/.test(phone)) return fail(res, '手机号格式不正确');

    const occupied = await User.findOne({ where: { phone, id: { [Op.ne]: req.user.id } } });
    if (occupied) return fail(res, '该手机号已被其他账号绑定');

    const result = await sendPhoneVerifyCode(phone);
    if (result.dev) {
      return success(res, { dev: true, code: result.code }, `开发模式：验证码 ${result.code}`);
    }
    success(res, {}, '验证码已发送，5 分钟内有效');
  } catch (err) {
    // 阿里云业务错误（超频 / 号码异常 / 签名模板问题等）返回可读提示，而不是 500
    const aliyunMsg = mapAliyunSmsError(err);
    if (aliyunMsg) return fail(res, aliyunMsg);
    next(err);
  }
}

// 阿里云号码认证常见错误码 → 用户可读文案
function mapAliyunSmsError(err) {
  const code = err?.code || err?.data?.Code || '';
  switch (code) {
    case 'isv.BUSINESS_LIMIT_CONTROL':
    case 'Throttling.User':
      return '发送过于频繁，请稍后再试';
    case 'isv.MOBILE_NUMBER_ILLEGAL':
      return '手机号格式不正确';
    case 'isv.SMS_SIGNATURE_SCENE_ILLEGAL':
    case 'isv.SMS_TEMPLATE_ILLEGAL':
    case 'isv.SMS_SIGN_ILLEGAL':
      return '短信服务配置异常，请联系管理员';
    case 'InvalidAccessKeyId.NotFound':
    case 'SignatureDoesNotMatch':
      return '短信服务凭证无效，请联系管理员';
    default:
      return null;
  }
}

// 绑定/换绑手机号（需校验短信验证码）
export async function bindPhone(req, res, next) {
  try {
    const { phone, code } = req.body;
    if (!phone) return fail(res, '请输入手机号');
    if (!/^1[3-9]\d{9}$/.test(phone)) return fail(res, '手机号格式不正确');
    if (!code) return fail(res, '请输入短信验证码');

    const check = await checkPhoneVerifyCode(phone, code);
    if (!check.ok) return fail(res, check.message);

    const occupied = await User.findOne({ where: { phone, id: { [Op.ne]: req.user.id } } });
    if (occupied) return fail(res, '该手机号已被其他账号绑定');

    const user = await User.findByPk(req.user.id);
    user.phone = phone;
    await user.save();
    success(res, { phone: user.phone }, '手机号绑定成功');
  } catch (err) { next(err); }
}

// 解绑手机号
export async function unbindPhone(req, res, next) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user.phone) return fail(res, '未绑定手机号');
    user.phone = null;
    await user.save();
    success(res, {}, '手机号已解绑');
  } catch (err) { next(err); }
}

// 登录记录
export async function loginLogs(req, res, next) {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const limit = Math.min(50, Math.max(1, parseInt(pageSize) || 20));
    const offset = (Math.max(1, parseInt(page) || 1) - 1) * limit;
    const { rows, count } = await LoginLog.findAndCountAll({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']],
      limit, offset,
    });
    success(res, { list: rows, total: count }, 'ok');
  } catch (err) { next(err); }
}

// 账号注销（匿名化 + 软停用）
export async function deactivateAccount(req, res, next) {
  try {
    const { confirm } = req.body;
    if (confirm !== 'DELETE') return fail(res, '请输入 DELETE 以确认注销');

    const user = await User.findByPk(req.user.id);
    if (!user) return fail(res, '用户不存在', 404, 404);

    user.username = `deleted_${user.id}_${Date.now()}`;
    user.email = `deleted_${user.id}@removed.local`;
    user.password = null;
    user.nickname = '已注销用户';
    user.bio = null;
    user.avatar = null;
    user.phone = null;
    user.socialLinks = null;
    user.status = 'banned';
    await user.save();

    success(res, {}, '账号已注销');
  } catch (err) { next(err); }
}