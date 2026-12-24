"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ActionButton } from "@/components/common/ActionButton";
import { toast } from "react-hot-toast";
import { Loader2 } from "lucide-react";
import { useUser } from "@/context/UserContext";
import { useAccess } from "@/context/AccessContext";

interface UpgradeActionButtonProps {
  planCode: string;
  priceFormatted: string;
  colorDef: "green" | "blue" | "orange";
}

const POLICY_LINK_CLASS = "font-semibold text-[#D97706] underline hover:text-orange-700";

/** Opens in a new tab so reading a policy does not lose the purchase in progress. */
function PolicyLinks() {
  return (
    <>
      <Link href="/terms" target="_blank" className={POLICY_LINK_CLASS}>
        Điều khoản sử dụng
      </Link>
      ,{" "}
      <Link href="/privacy" target="_blank" className={POLICY_LINK_CLASS}>
        Chính sách bảo mật
      </Link>{" "}
      và{" "}
      <Link href="/chinh-sach-giao-dich" target="_blank" className={POLICY_LINK_CLASS}>
        Chính sách thanh toán &amp; hoàn tiền
      </Link>
    </>
  );
}

export function UpgradeActionButton({ planCode, priceFormatted, colorDef }: UpgradeActionButtonProps) {
  const router = useRouter();
  const { user } = useUser();
  const { showPaywall } = useAccess();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [agreed, setAgreed] = useState<boolean>(false);
  const consentDialogRef = useRef<HTMLDialogElement>(null);

  const handleUpgrade = () => {
    // Log in first: the page reloads after login, which would lose a consent given before it
    if (!user) {
      showPaywall("login", "/upgrade");
      return;
    }

    if (!agreed) {
      consentDialogRef.current?.showModal();
      return;
    }

    void createOrder();
  };

  const handleAgreeAndContinue = () => {
    setAgreed(true);
    consentDialogRef.current?.close();
    void createOrder();
  };

  const createOrder = async () => {
    setIsLoading(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode }),
      });

      if (response.status === 401) {
        setIsLoading(false);
        showPaywall("login", "/upgrade");
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.order) {
        throw new Error(
          response.status === 429 ? "Ba mẹ thao tác nhanh quá, vui lòng thử lại sau một phút." : data.error,
        );
      }

      // Redirect to the checkout page with the (new or reused pending) order ID
      router.push(`/upgrade/checkout?orderId=${data.order.id}`);
    } catch (error) {
      toast.error((error instanceof Error && error.message) || "Đã xảy ra lỗi, vui lòng thử lại sau.");
      console.error("Order creation error:", error);
      setIsLoading(false); // only set to false if error, since if success it redirects
    }
  };

  return (
    <div className="w-full space-y-3">
      <label className="flex items-start gap-2.5 text-left text-xs text-slate-600 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-amber-400 text-[#F57F17] focus:ring-[#F57F17] shrink-0"
        />
        <span>
          Tôi đã đọc và đồng ý với <PolicyLinks />.
        </span>
      </label>

      <ActionButton
        onClick={handleUpgrade}
        variant="glossy"
        color={colorDef}
        className="w-full py-3 text-lg font-extrabold shadow-lg"
        disabled={isLoading}
      >
        {isLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : `${priceFormatted} VND`}
      </ActionButton>

      <dialog
        ref={consentDialogRef}
        aria-labelledby="consent-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl backdrop:bg-black/50"
      >
        <h2 id="consent-title" className="mb-2 text-xl font-extrabold text-[#8B4513]">
          Xác nhận trước khi thanh toán
        </h2>
        <p className="mb-5 text-sm text-slate-600">
          Khi bấm &quot;Đồng ý và tiếp tục&quot;, ba mẹ xác nhận đã đọc và đồng ý với <PolicyLinks />.
        </p>
        <ActionButton
          onClick={handleAgreeAndContinue}
          variant="glossy"
          color={colorDef}
          className="h-auto w-full px-4 py-3 text-lg"
        >
          Đồng ý và tiếp tục
        </ActionButton>
        <button
          type="button"
          onClick={() => consentDialogRef.current?.close()}
          className="mt-4 w-full cursor-pointer py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
        >
          Để sau
        </button>
      </dialog>
    </div>
  );
}
