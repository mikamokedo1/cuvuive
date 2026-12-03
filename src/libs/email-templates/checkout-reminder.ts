import {
  ACCOUNT_HOLDER,
  ACCOUNT_NUM,
  BANK_NAME,
  SITE_URL,
  SUPPORT_EMAIL,
  buildSepayQrUrl,
} from "@/libs/constants/payment";

export interface CheckoutReminderData {
  orderId: number;
  amount: number;
  cartCode: string;
}

export const CHECKOUT_REMINDER_SUBJECT = "🦉 Đơn Premium của ba mẹ vẫn đang được giữ";

export function checkoutReminderUrl(orderId: number): string {
  return `${SITE_URL}/upgrade/checkout?orderId=${orderId}&utm_source=email&utm_medium=email&utm_campaign=checkout_reminder`;
}

/**
 * Email sent to a parent who created an order but did not pay it.
 * Carries the QR and transfer details so they can pay straight from the email.
 * Uses inline styles for email client compatibility.
 */
export function renderCheckoutReminderEmail({ orderId, amount, cartCode }: CheckoutReminderData): string {
  const amountText = `${amount.toLocaleString("vi-VN")} VND`;
  const qrUrl = buildSepayQrUrl(amount, cartCode);
  const checkoutUrl = checkoutReminderUrl(orderId);

  const row = (label: string, value: string, highlight = false) => `
          <tr>
            <td style="padding: 8px 0; color: #64748b; font-size: 14px; border-bottom: 1px solid #e2e8f0;">${label}</td>
            <td style="padding: 8px 0; text-align: right; font-size: 15px; font-weight: 800; border-bottom: 1px solid #e2e8f0; color: ${highlight ? "#ea580c" : "#1e3a8a"};">${value}</td>
          </tr>`;

  return `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Đơn Premium đang chờ thanh toán</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f0f7ff;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <tr>
      <td>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #ff9c01, #f97316); border-radius: 20px; padding: 28px; text-align: center;">
          <tr>
            <td>
              <img src="https://assets.cuthongminh.com/assets/logo-long.webp" alt="Cú Thông Minh" style="width: 256px; height: 56px;" />
            </td>
          </tr>
        </table>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background: white; border-radius: 20px; padding: 28px; margin-top: 20px; border: 1px solid #e2e8f0;">
          <tr>
            <td>
              <p style="font-size: 18px; font-weight: 800; color: #1e293b; margin: 0 0 12px;">Chào ba mẹ,</p>
              <p style="font-size: 15px; line-height: 1.6; color: #334155; margin: 0 0 12px;">
                Cú thấy ba mẹ đã tạo đơn nâng cấp <strong>Premium Trọn Đời</strong> nhưng chưa hoàn tất thanh toán.
                Đơn vẫn đang được giữ: chỉ cần trả một lần là bé được mở khoá toàn bộ bài học và trò chuyện với AI Cú, dùng mãi mãi.
              </p>
              <p style="font-size: 15px; line-height: 1.6; color: #334155; margin: 0 0 20px;">
                Ba mẹ có thể quét mã QR bên dưới bằng app ngân hàng để thanh toán ngay. Tài khoản được kích hoạt tự động sau vài giây.
              </p>

              <div style="text-align: center; margin: 0 0 20px;">
                <img src="${qrUrl}" alt="Mã QR thanh toán" width="220" height="220" style="width: 220px; height: 220px; border-radius: 12px; border: 2px dashed #cbd5e1; padding: 8px;" />
              </div>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 0 0 24px;">
                ${row("Ngân hàng", `${BANK_NAME} (${ACCOUNT_HOLDER})`)}
                ${row("Số tài khoản", ACCOUNT_NUM)}
                ${row("Số tiền", amountText, true)}
                ${row("Nội dung CK", cartCode, true)}
              </table>

              <div style="text-align: center; margin: 0 0 20px;">
                <a href="${checkoutUrl}" style="display: inline-block; background: #22c55e; color: white; font-size: 16px; font-weight: 800; text-decoration: none; padding: 14px 32px; border-radius: 14px;">Mở trang thanh toán</a>
              </div>

              <p style="font-size: 13px; line-height: 1.6; color: #64748b; margin: 0;">
                Nhớ ghi đúng nội dung chuyển khoản <strong>${cartCode}</strong> để hệ thống tự kích hoạt.
                Nếu ba mẹ đã chuyển khoản mà tài khoản chưa được nâng cấp, chỉ cần trả lời email này hoặc viết cho
                <a href="mailto:${SUPPORT_EMAIL}" style="color: #2563eb;">${SUPPORT_EMAIL}</a>, Cú sẽ kích hoạt ngay.
              </p>
            </td>
          </tr>
        </table>

        <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 20px 0 0;">
          Cú Thông Minh · Ba mẹ nhận email này vì đã tạo đơn nâng cấp trên cuthongminh.com. Cú chỉ nhắc một lần.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
