import { Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HeaderHomeWithSearch } from "@/components/layout/HeaderHomeWithSearch";
import { Footer } from "@/components/layout/Footer";
import { COMPANY } from "@/libs/constants/company";
import { PREMIUM_LIST_PRICE, PREMIUM_PRICE } from "@/libs/constants/pricing";

export const metadata: Metadata = {
  title: "Chính sách về giá | Cú Thông Minh",
  description: "Bảng giá gói học tập Cú Thông Minh, quy định thuế GTGT và hóa đơn điện tử.",
  alternates: { canonical: "/chinh-sach-gia" },
};

export default function PricingPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-[family-name:var(--font-nunito-sans)]">
      <HeaderHomeWithSearch />

      <main className="container mx-auto px-6 py-12 md:py-20 max-w-4xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 text-[#FF9C01] mb-6 shadow-sm">
            <Tag className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-[family-name:var(--font-baloo-2)] text-slate-900 mb-4 tracking-tight">
            Chính Sách Về Giá
          </h1>
          <p className="text-base text-slate-500">
            Cập nhật lần cuối: 08 tháng 12, 2026 &bull; Đơn vị vận hành: {COMPANY.LEGAL_NAME} (MST: {COMPANY.TAX_CODE})
          </p>
        </div>

        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 md:p-12 prose prose-slate max-w-none prose-headings:font-[family-name:var(--font-baloo-2)] prose-headings:text-slate-900 prose-a:text-[#FF9C01] hover:prose-a:text-orange-600">
          <h2 className="text-2xl font-bold mt-2 mb-4 border-b pb-2">1. Bảng giá niêm yết</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Tài khoản Miễn phí (Free):</strong> 0đ — cho phép phụ huynh và bé trải nghiệm các bài học đầu
              tiên của mỗi trò chơi trước khi nâng cấp.
            </li>
            <li>
              <strong>Gói Premium Trọn Đời:</strong>{" "}
              <strong>{PREMIUM_PRICE.toLocaleString("vi-VN")}đ</strong> (giá niêm yết gốc{" "}
              <s>{PREMIUM_LIST_PRICE.toLocaleString("vi-VN")}đ</s>) — thanh toán một lần duy nhất, mở khóa toàn bộ
              kho trò chơi và tính năng học tập trên web, không cần gia hạn định kỳ.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">2. Thuế, phí &amp; Tính minh bạch</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              Giá niêm yết bằng <strong>đồng Việt Nam (VNĐ)</strong> tại trang{" "}
              <Link href="/upgrade">Nâng cấp Premium</Link> là <strong>giá cuối cùng đã bao gồm thuế GTGT</strong> theo
              quy định pháp luật hiện hành.
            </li>
            <li>
              Phụ huynh không phải trả thêm bất kỳ chi phí ẩn, phí vận chuyển hay phí gia hạn nào ngoài số tiền hiển
              thị trên màn hình thanh toán.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">3. Thay đổi giá &amp; Hóa đơn điện tử</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              {COMPANY.LEGAL_NAME} có quyền điều chỉnh giá bán hoặc áp dụng khuyến mãi theo từng thời kỳ nhưng{" "}
              <strong>không ảnh hưởng</strong> đến các tài khoản đã thanh toán thành công trước đó.
            </li>
            <li>
              Phụ huynh hoặc đơn vị có nhu cầu xuất hóa đơn điện tử GTGT vui lòng gửi thông tin (Mã đơn hàng, Tên đơn
              vị/cá nhân, MST, Địa chỉ, Email) về <strong>{COMPANY.SUPPORT_EMAIL}</strong> hoặc Hotline{" "}
              <strong>{COMPANY.HOTLINE_DISPLAY}</strong> trong vòng <strong>07 ngày</strong> kể từ ngày thanh toán.
            </li>
          </ul>
        </div>
      </main>

      <Footer />
    </div>
  );
}
