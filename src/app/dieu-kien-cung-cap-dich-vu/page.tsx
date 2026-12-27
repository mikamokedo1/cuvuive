import { BookCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HeaderHomeWithSearch } from "@/components/layout/HeaderHomeWithSearch";
import { Footer } from "@/components/layout/Footer";
import { COMPANY } from "@/libs/constants/company";

export const metadata: Metadata = {
  title: "Điều kiện cung cấp dịch vụ | Cú Thông Minh",
  description: "Điều kiện sử dụng, phương thức cung ứng dịch vụ giáo dục trực tuyến và phạm vi cung cấp trên Cú Thông Minh.",
  alternates: { canonical: "/dieu-kien-cung-cap-dich-vu" },
};

export default function ServiceConditionsPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-[family-name:var(--font-nunito-sans)]">
      <HeaderHomeWithSearch />

      <main className="container mx-auto px-6 py-12 md:py-20 max-w-4xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mb-6 shadow-sm">
            <BookCheck className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-[family-name:var(--font-baloo-2)] text-slate-900 mb-4 tracking-tight">
            Điều Kiện Cung Cấp Dịch Vụ
          </h1>
          <p className="text-base text-slate-500">
            Cập nhật lần cuối: 08 tháng 12, 2026 &bull; Đơn vị vận hành: {COMPANY.LEGAL_NAME} (MST: {COMPANY.TAX_CODE})
          </p>
        </div>

        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 md:p-12 prose prose-slate max-w-none prose-headings:font-[family-name:var(--font-baloo-2)] prose-headings:text-slate-900 prose-a:text-[#FF9C01] hover:prose-a:text-orange-600">
          <h2 className="text-2xl font-bold mt-2 mb-4 border-b pb-2">1. Dịch vụ &amp; Phương thức cung ứng</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              Cú Thông Minh (<a href={COMPANY.WEBSITE}>{COMPANY.WEBSITE}</a>) cung cấp nền tảng trò chơi giáo dục
              tương tác và bài học trực tuyến dành cho trẻ em từ 3 đến 8 tuổi.
            </li>
            <li>
              Dịch vụ được cung ứng hoàn toàn trên môi trường số (Web App),{" "}
              <strong>không giao nhận hàng hóa vật lý</strong> và không có lớp học trực tiếp.
            </li>
            <li>
              <strong>Thời gian kích hoạt:</strong> Gói Premium được kích hoạt tự động trong vòng{" "}
              <strong>tức thì đến tối đa 05 phút</strong> sau khi giao dịch thanh toán chuyển khoản được ghi nhận thành
              công.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">2. Điều kiện đối với người sử dụng</h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Phụ huynh / Người giám hộ:</strong> Tài khoản do người lớn từ đủ <strong>18 tuổi trở lên</strong>{" "}
              tạo lập và quản lý; trẻ em không tự ý đăng ký tài khoản hay thực hiện giao dịch thanh toán.
            </li>
            <li>
              <strong>Thiết bị &amp; kết nối:</strong> Sử dụng trên điện thoại, máy tính bảng hoặc máy tính có trình
              duyệt web hiện đại và kết nối Internet ổn định (không giới hạn số lượng thiết bị đăng nhập cho gia đình).
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">3. Phạm vi &amp; Hạn chế cung cấp</h2>
          <ul className="space-y-2 text-slate-600">
            <li>Cung cấp trên phạm vi toàn quốc Việt Nam và quốc tế qua Internet.</li>
            <li>
              Tài khoản chỉ phục vụ nhu cầu học tập cá nhân trong gia đình, nghiêm cấm hành vi chia sẻ thương mại công
              khai, dùng bot hoặc can thiệp trái phép vào mã nguồn hệ thống (chi tiết tại{" "}
              <Link href="/terms">Điều khoản sử dụng</Link>).
            </li>
          </ul>
        </div>
      </main>

      <Footer />
    </div>
  );
}
