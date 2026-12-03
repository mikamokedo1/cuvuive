// Bank transfer details shown on the checkout page and in checkout reminder emails.
// SePay matches incoming transfers to orders by the cart code in the transfer description.
export const BANK_NAME = "VietinBank";
export const ACCOUNT_NUM = "104879547120";
export const ACCOUNT_HOLDER = "LE CAO QUY";

export const SITE_URL = "https://cuthongminh.com";
export const SUPPORT_EMAIL = "support@cuthongminh.com";

export function buildSepayQrUrl(amount: number | null | undefined, cartCode: string): string {
  const base = `https://qr.sepay.vn/img?acc=${ACCOUNT_NUM}&bank=${BANK_NAME}`;
  return amount && amount > 0 ? `${base}&amount=${amount}&des=${cartCode}` : `${base}&des=${cartCode}`;
}
