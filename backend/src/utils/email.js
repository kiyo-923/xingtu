import nodemailer from 'nodemailer';

let transporter = null;

function getConfig() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '465');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;
  if (!host || !user || !pass) return null;
  return { host, port, user, pass, from };
}

export function isEmailConfigured() {
  return getConfig() !== null;
}

export async function sendVerificationEmail(email, code) {
  const cfg = getConfig();
  const subject = '【星途】邮箱验证码';
  const html = `
    <div style="font-family: -apple-system, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
      <div style="background: linear-gradient(135deg, #8b5cf6, #ec4899); color: white; padding: 24px; border-radius: 12px 12px 0 0;">
        <h2 style="margin: 0;">星途博客</h2>
        <p style="margin: 4px 0 0; opacity: 0.9;">验证码</p>
      </div>
      <div style="background: white; padding: 24px; border: 1px solid #eee; border-radius: 0 0 12px 12px;">
        <p>你好！你的注册验证码是：</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #7c3aed; text-align: center; padding: 16px; background: #f5f3ff; border-radius: 8px; margin: 12px 0;">${code}</div>
        <p style="color: #666; font-size: 13px;">验证码 5 分钟内有效，请勿告诉他人。</p>
      </div>
    </div>`;

  if (!cfg) {
    return { dev: true, message: '未配置 SMTP，开发模式：直接返回验证码', code };
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    });
  }

  await transporter.sendMail({
    from: `星途 <${cfg.from}>`,
    to: email,
    subject,
    html,
  });

  return { dev: false };
}