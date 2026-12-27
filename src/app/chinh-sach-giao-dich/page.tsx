import { ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HeaderHomeWithSearch } from "@/components/layout/HeaderHomeWithSearch";
import { Footer } from "@/components/layout/Footer";
import { COMPANY } from "@/libs/constants/company";

export const metadata: Metadata = {
  title: "Chính sách thanh toán, giao dịch & khiếu nại | Cú Thông Minh",
  description:
    "Điều kiện giao dịch chung, chính sách giá, thanh toán, kích hoạt gói Premium, đổi trả hoàn tiền và giải quyết khiếu nại trên Cú Thông Minh.",
  alternates: {
    canonical: "/chinh-sach-giao-dich",
  },
  openGraph: {
    title: "Chính sách thanh toán, giao dịch & khiếu nại | Cú Thông Minh",
    description:
      "Điều kiện giao dịch chung, chính sách giá, thanh toán, kích hoạt gói Premium, đổi trả hoàn tiền và giải quyết khiếu nại trên Cú Thông Minh.",
    images: [{ url: "/og-image.webp", width: 1200, height: 630, alt: "Cú Thông Minh - Chính sách giao dịch" }],
  },
};

export default function TransactionPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-[family-name:var(--font-nunito-sans)]">
      <HeaderHomeWithSearch />

      <main className="container mx-auto px-6 py-12 md:py-20 max-w-4xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 text-[#FF9C01] mb-6 shadow-sm">
            <ReceiptText className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-[family-name:var(--font-baloo-2)] text-slate-900 mb-4 tracking-tight">
            Chính Sách Thanh Toán &amp; Giao Dịch
          </h1>
          <p className="text-lg text-slate-500">Cập nhật lần cuối: 07 tháng 12, 2026</p>
        </div>

        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 md:p-12 prose prose-slate max-w-none prose-headings:font-[family-name:var(--font-baloo-2)] prose-headings:text-slate-900 prose-a:text-[#FF9C01] hover:prose-a:text-orange-600">
          <h2 className="text-2xl font-bold mt-2 mb-4 border-b pb-2">1. Thông tin đơn vị cung cấp dịch vụ</h2>
          <p className="text-slate-600">
            Nền tảng giáo dục trực tuyến <strong>Cú Thông Minh</strong> (
            <a href={COMPANY.WEBSITE}>{COMPANY.WEBSITE}</a>) thuộc quyền sở hữu và vận hành bởi:
          </p>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Tên doanh nghiệp:</strong> {COMPANY.LEGAL_NAME}
            </li>
            <li>
              <strong>Mã số doanh nghiệp / MST:</strong> {COMPANY.TAX_CODE} (Cấp ngày {COMPANY.ISSUE_DATE} tại{" "}
              {COMPANY.ISSUING_AUTHORITY})
            </li>
            <li>
              <strong>Địa chỉ trụ sở:</strong> {COMPANY.ADDRESS}
            </li>
            <li>
              <strong>Người đại diện pháp luật:</strong> {COMPANY.LEGAL_REPRESENTATIVE} (
              {COMPANY.LEGAL_REPRESENTATIVE_TITLE})
            </li>
            <li>
              <strong>Hotline:</strong> {COMPANY.HOTLINE_DISPLAY} &bull; <strong>Email:</strong> {COMPANY.SUPPORT_EMAIL}
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2" id="gia-ca">
            2. Chính sách giá &amp; Hóa đơn GTGT
          </h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              Giá gói dịch vụ (ví dụ: gói <strong>Premium Trọn Đời</strong>) được niêm yết công khai bằng đồng Việt
              Nam (VNĐ) tại trang <Link href="/upgrade">Nâng cấp Premium</Link> và đã bao gồm thuế GTGT theo quy định
              pháp luật hiện hành.
            </li>
            <li>
              Không phát sinh thêm bất kỳ chi phí ẩn nào ngoài số tiền hiển thị tại màn hình thanh toán.
            </li>
            <li>
              Phụ huynh/tổ chức có nhu cầu xuất hóa đơn điện tử GTGT vui lòng gửi thông tin về{" "}
              <strong>{COMPANY.SUPPORT_EMAIL}</strong> trong vòng 07 ngày kể từ ngày thanh toán thành công.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2" id="thanh-toan">
            3. Chính sách thanh toán
          </h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Phương thức thanh toán:</strong> Hỗ trợ thanh toán trực tuyến qua chuyển khoản ngân hàng nội địa
              bằng mã QR (VietQR / SePay).
            </li>
            <li>
              <strong>Đối tượng thực hiện giao dịch:</strong> Việc đăng ký tài khoản và thanh toán gói học tập phải do
              phụ huynh hoặc người giám hộ hợp pháp từ 18 tuổi trở lên thực hiện.
            </li>
            <li>
              Trước khi tạo đơn hàng và chuyển khoản, phụ huynh được kiểm tra đầy đủ thông tin gói dịch vụ, giá tiền và
              xác nhận đồng ý với <Link href="/terms">Điều khoản sử dụng</Link> cùng{" "}
              <Link href="/privacy">Chính sách bảo mật</Link>.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2" id="cung-ung">
            4. Chính sách cung ứng &amp; kích hoạt dịch vụ
          </h2>
          <ul className="space-y-2 text-slate-600">
            <li>
              Cú Thông Minh là nền tảng học tập trực tuyến (Web App), <strong>không giao nhận hàng hóa vật lý</strong>{" "}
              và không phát sinh phí vận chuyển.
            </li>
            <li>
              <strong>Thời gian kích hoạt:</strong> Ngay sau khi phụ huynh chuyển khoản đúng số tiền và nội dung giao
              dịch, hệ thống đối soát tự động sẽ kích hoạt quyền lợi Premium cho tài khoản trong vòng{" "}
              <strong>vài phút (tối đa 05 phút)</strong>.
            </li>
            <li>
              Tài khoản Premium sử dụng được trên mọi thiết bị có trình duyệt web (điện thoại, máy tính bảng, máy tính
              bàn) trên phạm vi toàn quốc và quốc tế.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2" id="hoan-tien">
            5. Chính sách đổi trả &amp; hoàn tiền
          </h2>
          <p className="text-slate-600">
            Phụ huynh có thể cho bé trải nghiệm miễn phí các bài học mở đầu trước khi nâng cấp gói Premium. Sau khi
            thanh toán, {COMPANY.LEGAL_NAME} áp dụng chính sách hỗ trợ đổi trả/hoàn tiền trong các trường hợp sau:
          </p>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Chuyển khoản nhầm, chuyển dư hoặc thanh toán trùng lặp:</strong> Hoàn trả 100% phần tiền dư/trùng
              qua chuyển khoản ngân hàng trong vòng <strong>03 – 05 ngày làm việc</strong> kể từ khi xác minh giao dịch.
            </li>
            <li>
              <strong>Lỗi kỹ thuật từ hệ thống:</strong> Nếu tài khoản không được kích hoạt hoặc gặp lỗi nghiêm trọng
              không thể khắc phục khiến bé không thể sử dụng dịch vụ trong vòng <strong>07 ngày</strong> đầu tiên kể từ
              ngày mua, phụ huynh được hoàn trả 100% giá trị đơn hàng.
            </li>
            <li>
              Các yêu cầu hoàn tiền hợp lệ được xử lý qua chuyển khoản ngân hàng chính chủ của người thanh toán.
            </li>
          </ul>

          <h2 className="text-2xl font-bold mt-10 mb-4 border-b pb-2" id="khieu-nai">
            6. Chính sách tiếp nhận &amp; giải quyết khiếu nại
          </h2>
          <p className="text-slate-600">
            Mọi thắc mắc, phản ánh hoặc khiếu nại liên quan đến chất lượng nội dung, thanh toán hoặc bảo mật dữ liệu,
            quý phụ huynh vui lòng liên hệ:
          </p>
          <ul className="space-y-2 text-slate-600">
            <li>
              <strong>Hotline:</strong> {COMPANY.HOTLINE_DISPLAY}
            </li>
            <li>
              <strong>Email:</strong> {COMPANY.SUPPORT_EMAIL}
            </li>
            <li>
              <strong>Địa chỉ tiếp nhận:</strong> {COMPANY.ADDRESS}
            </li>
          </ul>
          <p className="text-slate-600 mt-4">
            <strong>Quy trình xử lý:</strong> Chúng tôi xác nhận tiếp nhận trong vòng <strong>24 giờ làm việc</strong>{" "}
            và phản hồi phương án giải quyết trong vòng <strong>03 – 07 ngày làm việc</strong>. Mọi tranh chấp không thể
            giải quyết qua thương lượng sẽ được đưa ra Tòa án nhân dân có thẩm quyền tại Việt Nam theo pháp luật hiện
            hành.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
