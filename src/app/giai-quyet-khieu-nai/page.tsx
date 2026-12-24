import { MessageSquareWarning } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HeaderHomeWithSearch } from "@/components/layout/HeaderHomeWithSearch";
import { Footer } from "@/components/layout/Footer";
import { COMPANY } from "@/libs/constants/company";

export const metadata: Metadata = {
  title: "Giải quyết khiếu nại | Cú Thông Minh",
  description: "Kênh tiếp nhận, thời hạn phản hồi và quy trình giải quyết khiếu nại của phụ huynh tại Cú Thông Minh.",
  alternates: { canonical: "/giai-quyet-khieu-nai" },
};

export default function ComplaintResolutionPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-[family-name:var(--font-nunito-sans)]">
      <HeaderHomeWithSearch />

      <main className="container mx-auto px-6 py-12 md:py-20 max-w-4xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-rose-100 text-rose-600 mb-6 shadow-sm">
            <MessageSquareWarning className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-[family-name:var(--font-baloo-2)] text-slate-900 mb-4 tracking-tight">
            Giải Quyết Khiếu Nại
          </h1>
          <p className="text-base text-slate-500">
            Cập nhật lần cuối: 08 tháng 12, 2026 &bull; Đơn vị vận hành: {COMPANY.LEGAL_NAME} (MST: {COMPANY.TAX_CODE})
          </p>
        </div>

        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 md:p-12 prose prose-slate max-w-none prose-headings:font-[family-name:var(--font-baloo-2)] prose-headings:text-slate-900 prose-a:text-[#FF9C01] hover:prose-a:text-orange-600">
          <h2 className="text-2xl font-bold mt-2 mb-4 border-b pb-2">1. Kênh tiếp nhận phản ánh &amp; khiếu nại</h2>
          <p className="text-slate-600">
            Quý phụ huynh có thể gửi mọi thắc mắc, phản ánh hoặc khiếu nại về dịch vụ, thanh toán và bảo mật dữ liệu
            qua các kênh chính thức sau:
          </p>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Hotline:</strong> {COMPANY.HOTLINE_DISPLAY}
            </li>
            <li>
              <strong>Email:</strong> {COMPANY.SUPPORT_EMAIL}
            </li>
            <li>
              <strong>Trang góp ý trực tuyến:</strong> <Link href="/feedback">Gửi góp ý cho Cú Thông Minh</Link>
            </li>
            <li>
              <strong>Địa chỉ trụ sở tiếp nhận:</strong> {COMPANY.ADDRESS}
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">2. Quy trình &amp; Thời hạn xử lý</h2>
          <ol className="space-y-2 text-slate-600">
            <li>
              <strong>Tiếp nhận &amp; xác nhận (trong vòng 24 giờ làm việc):</strong> Xác nhận đã nhận phản ánh của phụ
              huynh qua email hoặc điện thoại.
            </li>
            <li>
              <strong>Kiểm tra &amp; giải quyết (03 – 07 ngày làm việc):</strong> Đối soát giao dịch, kiểm tra lỗi kỹ
              thuật và thực hiện khắc phục hoặc hoàn tiền theo{" "}
              <Link href="/cham-dut-va-hoan-tien">Chính sách chấm dứt dịch vụ &amp; hoàn tiền</Link>.
            </li>
          </ol>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2">3. Giải quyết tranh chấp</h2>
          <p className="text-slate-600">
            Mọi tranh chấp phát sinh được ưu tiên giải quyết bằng thương lượng, hòa giải trên tinh thần bảo vệ quyền lợi
            hợp pháp của phụ huynh và trẻ em. Trường hợp không đạt được thỏa thuận, một trong các bên có quyền đưa vụ
            việc ra Tòa án nhân dân có thẩm quyền tại Việt Nam giải quyết theo quy định pháp luật.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
