"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Header from "@/components/layout/Header";
import { ActionButton } from "@/components/common/ActionButton";
import { Loader2, CheckCircle2, Copy, Check, Download } from "lucide-react";
import { toast } from "react-hot-toast";
const owlHi = "https://assets.cuthongminh.com/games/common/owl-say-hi.webp";
import { useUser } from "@/context/UserContext";
import { useAccess } from "@/context/AccessContext";
import { getPaywallSource, trackEvent } from "@/libs/analytics";
import { ACCOUNT_HOLDER, ACCOUNT_NUM, BANK_NAME, buildSepayQrUrl } from "@/libs/constants/payment";

type CopyField = "account" | "amount" | "code";

async function fetchQrFile(url: string, name: string): Promise<File | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return new File([blob], name, { type: blob.type || "image/png" });
  } catch {
    return null;
  }
}

function trackCheckout(name: string, params: Record<string, string> = {}) {
  const device = window.matchMedia("(pointer: coarse)").matches ? "mobile" : "desktop";
  trackEvent(name, { device, course_id: getPaywallSource() ?? "none", ...params });
}

function CheckoutContent() {
  const { refreshSubscription } = useUser();
  const { showPaywall } = useAccess();
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  const [orderInfo, setOrderInfo] = useState<{ amount: number; cartCode: string } | null>(null);
  const [status, setStatus] = useState<"pending" | "paid" | "error" | "login">("pending");
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState<CopyField | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [qrFile, setQrFile] = useState<File | null>(null);

  const copyToClipboard = async (value: string, field: CopyField) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    if (!orderId) {
      router.push("/upgrade");
      return;
    }

    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}/status`);
        if (res.status === 401) {
          // Opened from the reminder email while logged out: log in, then come back to this order
          setStatus("login");
          showPaywall("login", `/upgrade/checkout?orderId=${orderId}`);
          return;
        }
        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        setStatus(data.status);
        if (data.amount && data.cartCode) {
          setOrderInfo({ amount: data.amount, cartCode: data.cartCode });
        } else {
          setOrderInfo({ amount: 0, cartCode: `SEVQR${orderId}` });
        }
      } catch (err) {
        console.error(err);
        setStatus("error");
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();

    // Polling interval
    const interval = setInterval(async () => {
      if (status === "paid" || status === "login") return;

      try {
        const res = await fetch(`/api/orders/${orderId}/status`);
        const data = await res.json();
        if (data.status === "paid") {
          setStatus("paid");
          clearInterval(interval);
          fireConfetti();
        }
      } catch {
        // ignore polling errors
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [orderId, router, status, showPaywall]);

  useEffect(() => {
    setIsMobile(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Fetch the QR image ahead of time: iPhone only opens the share sheet right after a tap,
  // so it cannot wait for a download started by that tap.
  const qrCartCode = orderInfo?.cartCode;
  const qrAmount = orderInfo?.amount;
  useEffect(() => {
    if (!qrCartCode) return;
    let cancelled = false;
    fetchQrFile(buildSepayQrUrl(qrAmount, qrCartCode), `QR-CuThongMinh-${qrCartCode}.png`).then((file) => {
      if (!cancelled) setQrFile(file);
    });
    return () => {
      cancelled = true;
    };
  }, [qrCartCode, qrAmount]);

  // One view event per order and page load, to measure the step between paywall click and purchase
  useEffect(() => {
    if (!qrCartCode || status !== "pending") return;
    trackCheckout("checkout_view");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrCartCode]);

  // Report the sale to GA once per order, crediting the game whose paywall led here.
  useEffect(() => {
    if (status !== "paid" || !orderId || !orderInfo) return;
    const key = `purchase_tracked_${orderId}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      // storage unavailable: still report, at worst twice
    }
    trackEvent("purchase", {
      transaction_id: orderInfo.cartCode,
      value: orderInfo.amount,
      currency: "VND",
      course_id: getPaywallSource() ?? "none",
    });
  }, [status, orderId, orderInfo]);

  const fireConfetti = async () => {
    const confetti = (await import("canvas-confetti")).default;
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: ReturnType<typeof setInterval> = setInterval(function () {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
      });
    }, 250);
  };

  const handleBack = async () => {
    await refreshSubscription();
    router.push("/games");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-sky-100 flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-sky-500 mb-4" />
        <p className="text-gray-600 font-nunito font-bold text-lg">Đang tải thông tin thanh toán...</p>
      </div>
    );
  }

  if (status === "login") {
    return (
      <div className="min-h-screen bg-sky-100 flex flex-col items-center justify-center font-nunito p-4 text-center">
        <h1 className="text-2xl font-bold text-[#8B4513] mb-4">Ba mẹ đăng nhập để tiếp tục thanh toán</h1>
        <p className="text-gray-600 mb-8">Đơn nâng cấp vẫn đang được giữ cho ba mẹ.</p>
        <ActionButton
          onClick={() => showPaywall("login", `/upgrade/checkout?orderId=${orderId}`)}
          variant="glossy"
          color="blue"
        >
          Đăng nhập
        </ActionButton>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen bg-sky-100 flex flex-col items-center justify-center font-nunito p-4 text-center">
        <h1 className="text-3xl font-bold text-red-500 mb-4">Có lỗi xảy ra!</h1>
        <p className="text-gray-600 mb-8">Không thể tìm thấy hóa đơn. Vui lòng thử lại.</p>
        <ActionButton onClick={() => router.push("/upgrade")} variant="glossy" color="blue">
          Quay lại bảng giá
        </ActionButton>
      </div>
    );
  }

  const qrUrl = buildSepayQrUrl(orderInfo?.amount, orderInfo?.cartCode ?? `SEVQR${orderId}`);
  const qrFileName = `QR-CuThongMinh-${orderInfo?.cartCode || "thanh-toan"}.png`;

  const downloadQrFile = (file: Blob) => {
    const blobUrl = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = qrFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  };

  const handleSaveQr = async () => {
    const file = qrFile ?? (await fetchQrFile(qrUrl, qrFileName));
    if (!file) {
      // Could not fetch the image: open it so the parent can long-press to save it
      trackCheckout("checkout_qr_save", { method: "open" });
      window.open(qrUrl, "_blank");
      return;
    }

    // On phones, the share sheet is the only way to put the image in the photo library
    // ("Lưu hình ảnh" on iPhone), which is where bank apps look for QR images.
    // A plain download lands in Files on iPhone, where the bank app cannot see it.
    if (isMobile && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        trackCheckout("checkout_qr_save", { method: "share" });
        toast.success("Mở app ngân hàng → Quét QR → chọn ảnh vừa lưu", { duration: 6000 });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          trackCheckout("checkout_qr_save", { method: "share_cancel" });
          return;
        }
        // NotAllowedError and others: fall through to a plain download
      }
    }

    downloadQrFile(file);
    trackCheckout("checkout_qr_save", { method: "download" });
    if (isMobile) toast.success("Đã tải ảnh QR. Mở app ngân hàng → Quét QR → chọn ảnh vừa tải", { duration: 6000 });
  };

  const handleCopy = (value: string, field: CopyField) => {
    copyToClipboard(value, field);
    trackCheckout("checkout_copy", { field });
  };

  const copyButton = (value: string, field: CopyField, primary = false) => (
    <button
      type="button"
      onClick={() => handleCopy(value, field)}
      className={
        primary
          ? "flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs whitespace-nowrap shrink-0"
          : "flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
      }
    >
      {copiedField === field ? (
        <>
          <Check className={`w-3.5 h-3.5 shrink-0 ${primary ? "" : "text-green-600"}`} />
          <span className={primary ? "" : "text-green-600"}>Đã chép</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5 shrink-0" />
          <span>Sao chép</span>
        </>
      )}
    </button>
  );

  const qrBlock = (
    <div className="flex flex-col items-center gap-3 bg-gray-50 p-4 rounded-2xl border-2 border-dashed border-gray-300 mb-6 w-full max-w-sm">
      {isMobile && (
        <p className="text-sm font-bold text-gray-700 self-start text-left">
          Cách 2: Lưu ảnh QR rồi mở app ngân hàng → Quét QR → chọn ảnh
        </p>
      )}
      <Image src={qrUrl} alt="QR Code" width={260} height={260} className="rounded-xl shadow-sm" unoptimized />

      <button
        type="button"
        onClick={handleSaveQr}
        className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-extrabold text-sm sm:text-base shadow-md transition-all cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>{isMobile ? "Lưu ảnh QR vào thư viện ảnh" : "Tải ảnh mã QR"}</span>
      </button>
    </div>
  );

  const bankDetailsBlock = (
    <div className="w-full bg-blue-50/60 p-3.5 sm:p-6 rounded-2xl border border-blue-100 text-left mb-6 flex flex-col gap-3">
      {isMobile && (
        <p className="text-sm font-bold text-gray-700">
          Cách 1: Sao chép từng dòng rồi dán vào app ngân hàng
        </p>
      )}
      <div className="flex justify-between items-center border-b border-blue-100 pb-2.5 gap-2">
        <span className="text-gray-500 font-semibold text-xs sm:text-base whitespace-nowrap shrink-0">Ngân hàng</span>
        <span className="font-extrabold text-blue-900 text-xs sm:text-base text-right">
          {BANK_NAME} ({ACCOUNT_HOLDER})
        </span>
      </div>

      <div className="flex justify-between items-center border-b border-blue-100 pb-2.5 gap-2">
        <span className="text-gray-500 font-semibold text-xs sm:text-base whitespace-nowrap shrink-0">Số tài khoản</span>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="font-extrabold tracking-wider text-blue-900 text-sm sm:text-lg whitespace-nowrap">
            {ACCOUNT_NUM}
          </span>
          {copyButton(ACCOUNT_NUM, "account")}
        </div>
      </div>

      <div className="flex justify-between items-center border-b border-blue-100 pb-2.5 gap-2">
        <span className="text-gray-500 font-semibold text-xs sm:text-base whitespace-nowrap shrink-0">Số tiền</span>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="font-extrabold text-red-600 text-sm sm:text-lg whitespace-nowrap">
            {orderInfo?.amount ? `${orderInfo.amount.toLocaleString("vi-VN")} VND` : "---"}
          </span>
          {orderInfo?.amount ? copyButton(`${orderInfo.amount}`, "amount") : null}
        </div>
      </div>

      <div className="flex justify-between items-center pt-1 gap-2">
        <span className="text-gray-500 font-semibold text-xs sm:text-base whitespace-nowrap shrink-0">Nội dung CK</span>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="font-extrabold font-mono bg-white px-2.5 py-1 rounded-lg shadow-inner text-orange-600 border border-orange-200 text-xs sm:text-base whitespace-nowrap">
            {orderInfo?.cartCode}
          </span>
          {orderInfo?.cartCode ? copyButton(orderInfo.cartCode, "code", true) : null}
        </div>
      </div>
      {isMobile && (
        <p className="text-xs text-gray-500 font-semibold">
          Ghi đúng nội dung <strong className="text-orange-600">{orderInfo?.cartCode}</strong> để hệ thống tự kích hoạt.
        </p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-sky-100 relative overflow-hidden font-nunito flex flex-col py-6 px-4">
      <Header />

      <div className="relative z-10 container mx-auto px-2 sm:px-4 pb-12 flex flex-col items-center mt-6">
        <div className="bg-white rounded-[32px] p-5 sm:p-8 md:p-10 shadow-2xl border-4 border-white flex flex-col items-center max-w-2xl w-full">
          {status === "paid" ? (
            <div className="flex flex-col items-center text-center animate-in fade-in zoom-in duration-500">
              <CheckCircle2 className="w-24 h-24 text-green-500 mb-6 drop-shadow-md" />
              <h1 className="text-4xl font-extrabold text-[#8B4513] mb-4">Thanh toán thành công!</h1>
              <p className="text-lg text-gray-600 mb-8 font-semibold">
                Cảm ơn bạn. Tài khoản Premium đã được kích hoạt. Chúc bé học thật vui!
              </p>
              <ActionButton onClick={handleBack} variant="glossy" color="green" className="px-8 py-3 text-lg">
                Bắt Đầu Học Ngay
              </ActionButton>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center w-full">
              <Image src={owlHi} alt="Owl Header" width={84} height={84} className="mb-3" />
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#8B4513] mb-1.5">
                {isMobile ? "Thanh Toán Chuyển Khoản" : "Thanh Toán Quét Mã QR"}
              </h1>
              <p className="text-gray-500 text-sm sm:text-base mb-5 font-medium max-w-lg">
                {isMobile
                  ? "Chọn một trong hai cách bên dưới. Tài khoản được kích hoạt tự động sau vài giây khi nhận được tiền."
                  : "Mở app ngân hàng trên điện thoại và quét mã QR bên dưới. Tài khoản được kích hoạt tự động sau vài giây."}
              </p>

              {/* On phones the QR on screen cannot be scanned by the same phone, so copy-paste comes first */}
              {isMobile ? (
                <>
                  {bankDetailsBlock}
                  {qrBlock}
                </>
              ) : (
                <>
                  {qrBlock}
                  {bankDetailsBlock}
                </>
              )}

              <div className="flex items-center gap-3 text-sky-600 bg-sky-50 px-6 py-3 rounded-full font-bold animate-pulse text-sm sm:text-base">
                <Loader2 className="w-5 h-5 animate-spin" />
                Đang chờ thanh toán (tự động kích hoạt sau 5 giây)...
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-sky-100 flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-sky-500" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
