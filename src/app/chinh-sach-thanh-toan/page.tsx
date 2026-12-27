import { CreditCard } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HeaderHomeWithSearch } from "@/components/layout/HeaderHomeWithSearch";
import { Footer } from "@/components/layout/Footer";
import { COMPANY } from "@/libs/constants/company";

export const metadata: Metadata = {
  title: "Chính sách thanh toán | Cú Thông Minh",
  description: "Phương thức thanh toán chuyển khoản VietQR, quy trình xác nhận và bảo mật giao dịch trên Cú Thông Minh.",
  alternates: { canonical: "/chinh-sach-thanh-toan" },
};

export default function PaymentPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-[family-name:var(--font-nunito-sans)]">
      <HeaderHomeWithSearch />

      <main className="container mx-auto px-6 py-12 md:py-20 max-w-4xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 text-blue-600 mb-6 shadow-sm">
            <CreditCard className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-[family-name:var(--font-baloo-2)] text-slate-900 mb-4 tracking-tight">
            Chính Sách Thanh Toán
          </h1>
          <p className="text-base text-slate-500">
            Cập nhật lần cuối: 08 tháng 12, 2026 &bull; Đơn vị vận hành: {COMPANY.LEGAL_NAME} (MST: {COMPANY.TAX_CODE})
          </p>
        </div>

        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 md:p-12 prose prose-slate max-w-none prose-headings:font-[family-name:var(--font-baloo-2)] prose-headings:text-slate-900 prose-a:text-[#FF9C01] hover:prose-a:text-orange-600">
          <h2 className="text-2xl font-bold mt-2 mb-4 border-b pb-2">1. Phương thức thanh toán</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Chuyển khoản ngân hàng nội địa (VietQR / SePay):</strong> Phụ huynh quét mã QR hoặc chuyển khoản
              đúng số tiền và nội dung chuyển khoản hiển thị tại trang thanh toán trên{" "}
              <Link href="/upgrade">cuthongminh.com/upgrade</Link>.
            </li>
            <li>
              Hệ thống đối soát tự động xác nhận giao dịch trong vòng vài phút (tối đa 05 phút) sau khi ngân hàng ghi
              nhận chuyển khoản thành công.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">2. Không tự động gia hạn / Không tự trừ tiền</h2>
          <p className="text-slate-600">
            Gói Premium Trọn Đời mua trên website <strong>cuthongminh.com</strong> là hình thức{" "}
            <strong>thanh toán một lần duy nhất</strong>, <strong>KHÔNG tự động gia hạn</strong> và không lưu thông tin
            thẻ/tài khoản ngân hàng để tự động trừ tiền định kỳ.
          </p>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">3. Xác nhận trước khi thanh toán &amp; Bảo mật</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              Việc đăng ký tài khoản và thanh toán gói học tập phải do phụ huynh hoặc người giám hộ hợp pháp từ đủ 18
              tuổi trở lên thực hiện.
            </li>
            <li>
              Trước khi tạo đơn hàng, phụ huynh được rà soát tên gói, tổng số tiền và tích chọn xác nhận đồng ý với{" "}
              <Link href="/terms">Điều khoản sử dụng</Link>, <Link href="/privacy">Chính sách bảo mật</Link> và{" "}
              <Link href="/cham-dut-va-hoan-tien">Chính sách hoàn tiền</Link>.
            </li>
            <li>
              {COMPANY.LEGAL_NAME} không thu thập hay lưu trữ mật khẩu ngân hàng, mã OTP hoặc số thẻ của phụ huynh.
            </li>
          </ul>
        </div>
      </main>

      <Footer />
    </div>
  );
}
