// 阿里云号码认证服务（Dypnsapi）短信认证封装
// 文档：https://help.aliyun.com/zh/pnvs/
// 验证码的生成、有效期、防刷与校验全部由阿里云托管，
// 服务端只负责「发送」与「校验结果判定」，无需自建验证码表。
import DypnsPkg from '@alicloud/dypnsapi20170525';
import { generateCode, verifyCode } from './verificationCode.js';

const Client = DypnsPkg.default;
const { SendSmsVerifyCodeRequest, CheckSmsVerifyCodeRequest } = DypnsPkg;

let client = null;

function getConfig() {
  const accessKeyId = process.env.ALIYUN_SMS_ACCESS_KEY_ID;
  const accessKeySecret = process.env.ALIYUN_SMS_ACCESS_KEY_SECRET;
  const sceneCode = process.env.ALIYUN_SMS_SCENE_CODE;
  if (!accessKeyId || !accessKeySecret || !sceneCode) return null;
  return {
    accessKeyId,
    accessKeySecret,
    sceneCode,
    endpoint: process.env.ALIYUN_SMS_ENDPOINT || 'dypnsapi.aliyuncs.com',
  };
}

export function isSmsConfigured() {
  return getConfig() !== null;
}

function getClient() {
  const cfg = getConfig();
  if (!cfg) return null;
  if (!client) {
    client = new Client({
      accessKeyId: cfg.accessKeyId,
      accessKeySecret: cfg.accessKeySecret,
      endpoint: cfg.endpoint,
    });
  }
  return client;
}

/**
 * 发送短信验证码
 * @param {string} phone 11 位手机号
 * @returns {Promise<{dev: boolean, code?: string}>}
 */
export async function sendPhoneVerifyCode(phone) {
  const cfg = getConfig();

  // 未配置阿里云凭证 / 场景 Code：进入开发模式，本地生成并直接返回验证码
  if (!cfg) {
    const code = generateCode(phone);
    console.log(`[dev-sms] 模拟向 ${phone} 发送验证码：${code}（5 分钟内有效）`);
    return { dev: true, code };
  }

  const c = getClient();
  const req = new SendSmsVerifyCodeRequest({
    phoneNumber: phone,
    sceneCode: cfg.sceneCode,
  });

  const resp = await c.sendSmsVerifyCode(req);
  const body = resp.body || {};
  if (body.code !== 'OK') {
    throw new Error(body.message || '短信验证码发送失败，请稍后重试');
  }
  return { dev: false };
}

/**
 * 校验短信验证码
 * @param {string} phone 11 位手机号
 * @param {string} code 用户输入的验证码
 * @returns {Promise<{ok: boolean, message?: string}>}
 */
export async function checkPhoneVerifyCode(phone, code) {
  const cfg = getConfig();

  // 开发模式：本地内存校验
  if (!cfg) {
    const result = verifyCode(phone, code);
    return result.ok ? { ok: true } : { ok: false, message: result.message };
  }

  const c = getClient();
  const req = new CheckSmsVerifyCodeRequest({
    phoneNumber: phone,
    sceneCode: cfg.sceneCode,
    verifyCode: String(code),
  });

  const resp = await c.checkSmsVerifyCode(req);
  const body = resp.body || {};
  if (body.code !== 'OK') {
    return { ok: false, message: body.message || '验证码校验失败，请稍后重试' };
  }
  // 注意：接口返回 OK 仅代表请求成功，验证码是否正确只看 Model.VerifyResult
  if (body.model?.verifyResult !== 'PASS') {
    return { ok: false, message: '验证码错误或已失效' };
  }
  return { ok: true };
}
