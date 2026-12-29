import nodemailer, { Transporter } from 'nodemailer';
import { env } from './env';

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return cachedTransporter;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendPasswordResetOtpEmail(
  toEmail: string,
  fullName: string,
  otp: string,
): Promise<void> {
  const transporter = getTransporter();
  const safeName = escapeHtml(fullName);

  if (!transporter) {
    if (env.NODE_ENV !== 'production') {
      console.log(
        `[Mailer][DEV] SMTP chưa được cấu hình. Mã OTP đặt lại mật khẩu cho ${toEmail}: ${otp} (hiệu lực 10 phút)`,
      );
      return;
    }
    throw new Error('Cấu hình SMTP chưa được thiết lập trên máy chủ');
  }

  const subject = '[An Tâm Clinic] Mã xác nhận OTP đặt lại mật khẩu';
  const text = [
    `Xin chào ${fullName},`,
    '',
    `Mã xác nhận OTP đặt lại mật khẩu của bạn là: ${otp}`,
    'Mã có hiệu lực trong vòng 10 phút và chỉ được nhập sai tối đa 5 lần.',
    '',
    'Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.',
    '',
    'Trân trọng,',
    'Phòng khám Đa khoa An Tâm Clinic',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1E293B; background: #F7F9FB; padding: 24px;">
      <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 24px;">
        <h2 style="margin: 0 0 8px; color: #0F766E; font-size: 20px;">An Tâm Clinic</h2>
        <p style="margin: 0 0 16px; font-size: 14px; color: #475569;">Xin chào <strong>${safeName}</strong>,</p>
        <p style="margin: 0 0 16px; font-size: 14px; color: #475569;">
          Bạn vừa yêu cầu đặt lại mật khẩu tài khoản tại Phòng khám An Tâm. Vui lòng sử dụng mã OTP bên dưới:
        </p>
        <div style="background: #F0FDFA; border: 1px solid #99F6E4; border-radius: 8px; padding: 16px; text-align: center; margin: 16px 0;">
          <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0F766E;">${otp}</span>
        </div>
        <p style="margin: 0 0 8px; font-size: 13px; color: #64748B;">
          • Mã có hiệu lực trong <strong>10 phút</strong> (tối đa 5 lần nhập sai).
        </p>
        <p style="margin: 0; font-size: 13px; color: #64748B;">
          • Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này để đảm bảo an toàn.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: toEmail,
    subject,
    text,
    html,
  });
}
