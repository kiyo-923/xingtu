// 验证码内存存储：{ email -> { code, expires, tries } }
const store = new Map();
const TTL = 5 * 60 * 1000; // 5 分钟
const MAX_TRIES = 3;

export function generateCode(email) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  store.set(email, { code, expires: Date.now() + TTL, tries: 0 });
  return code;
}

export function verifyCode(email, code) {
  const rec = store.get(email);
  if (!rec) return { ok: false, message: '验证码不存在或已失效，请重新获取' };
  if (Date.now() > rec.expires) {
    store.delete(email);
    return { ok: false, message: '验证码已过期，请重新获取' };
  }
  rec.tries += 1;
  if (rec.tries > MAX_TRIES) {
    store.delete(email);
    return { ok: false, message: '尝试次数过多，请重新获取验证码' };
  }
  if (rec.code !== code) {
    return { ok: false, message: '验证码错误' };
  }
  store.delete(email);
  return { ok: true };
}

export function hasCode(email) {
  const rec = store.get(email);
  if (!rec) return false;
  if (Date.now() > rec.expires) {
    store.delete(email);
    return false;
  }
  return true;
}