import { RefreshCw } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HeaderHomeWithSearch } from "@/components/layout/HeaderHomeWithSearch";
import { Footer } from "@/components/layout/Footer";
import { COMPANY } from "@/libs/constants/company";

export const metadata: Metadata = {
  title: "Chấm dứt dịch vụ và hoàn tiền | Cú Thông Minh",
  description: "Quy định ngừng sử dụng dịch vụ, xóa tài khoản và điều kiện, thời hạn hoàn tiền tại Cú Thông Minh.",
  alternates: { canonical: "/cham-dut-va-hoan-tien" },
};

export default function TerminationRefundPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-[family-name:var(--font-nunito-sans)]">
      <HeaderHomeWithSearch />

      <main className="container mx-auto px-6 py-12 md:py-20 max-w-4xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 text-amber-600 mb-6 shadow-sm">
            <RefreshCw className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-[family-name:var(--font-baloo-2)] text-slate-900 mb-4 tracking-tight">
            Chấm Dứt Dịch Vụ &amp; Hoàn Tiền
          </h1>
          <p className="text-base text-slate-500">
            Cập nhật lần cuối: 08 tháng 12, 2026 &bull; Đơn vị vận hành: {COMPANY.LEGAL_NAME} (MST: {COMPANY.TAX_CODE})
          </p>
        </div>

        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 md:p-12 prose prose-slate max-w-none prose-headings:font-[family-name:var(--font-baloo-2)] prose-headings:text-slate-900 prose-a:text-[#FF9C01] hover:prose-a:text-orange-600">
          <h2 className="text-2xl font-bold mt-2 mb-4 border-b pb-2">1. Ngừng sử dụng &amp; Chấm dứt dịch vụ</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              Gói Premium Trọn Đời mua trên website <strong>không tự động gia hạn</strong>, nên phụ huynh không cần thao
              tác hủy gia hạn định kỳ.
            </li>
            <li>
              <strong>Xóa tài khoản:</strong> Phụ huynh có thể ngừng sử dụng và xóa vĩnh viễn tài khoản cùng toàn bộ dữ
              liệu học tập của bé bất cứ lúc nào trong phần <em>Cài đặt → Xóa Tài Khoản</em> hoặc gửi email theo hướng
              dẫn tại <Link href="/privacy#delete-data">Chính sách bảo mật</Link>.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">2. Các trường hợp được hoàn tiền</h2>
          <p className="text-slate-600">
            {COMPANY.LEGAL_NAME} áp dụng chính sách hỗ trợ đổi trả / hoàn tiền cho phụ huynh trong các trường hợp sau:
          </p>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Chuyển khoản nhầm, chuyển dư hoặc thanh toán trùng lặp:</strong> Hoàn trả <strong>100% số tiền dư hoặc trùng</strong>.
            </li>
            <li>
              <strong>Lỗi kỹ thuật từ hệ thống:</strong> Nếu tài khoản không được kích hoạt sau thanh toán hoặc gặp lỗi
              nghiêm trọng từ hệ thống không thể khắc phục khiến bé không thể sử dụng trong vòng{" "}
              <strong>07 ngày đầu tiên</strong> kể từ ngày thanh toán, phụ huynh được hoàn trả <strong>100% giá trị đơn hàng</strong>.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">3. Thời hạn &amp; Phương thức hoàn tiền</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              Tiền hoàn được chuyển về tài khoản ngân hàng chính chủ của phụ huynh trong vòng{" "}
              <strong>03 – 05 ngày làm việc</strong> kể từ khi {COMPANY.LEGAL_NAME} xác minh xong yêu cầu hợp lệ.
            </li>
            <li>
              Kênh gửi yêu cầu hoàn tiền: Email <strong>{COMPANY.SUPPORT_EMAIL}</strong> hoặc Hotline{" "}
              <strong>{COMPANY.HOTLINE_DISPLAY}</strong> kèm mã đơn hàng / ảnh chụp biên lai chuyển khoản.
            </li>
          </ul>
        </div>
      </main>

      <Footer />
    </div>
  );
}
