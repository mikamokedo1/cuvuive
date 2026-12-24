// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { UpgradeActionButton } from "./UpgradeActionButton";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  showPaywall: vi.fn(),
  user: { current: null as { id: string } | null },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/context/UserContext", () => ({ useUser: () => ({ user: mocks.user.current }) }));
vi.mock("@/context/AccessContext", () => ({ useAccess: () => ({ showPaywall: mocks.showPaywall }) }));
vi.mock("@/libs/utils/playSound", () => ({ playButtonSound: vi.fn() }));

const fetchMock = vi.fn();
const dialog = () => document.querySelector("dialog")!;
const clickBuy = () => fireEvent.click(screen.getByText("299.000 VND"));

describe("UpgradeActionButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user.current = { id: "u1" };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ order: { id: 42 } }) });
    vi.stubGlobal("fetch", fetchMock);
    // jsdom does not implement modal dialogs
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    render(<UpgradeActionButton planCode="lifetime" priceFormatted="299.000" colorDef="orange" />);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("asks for consent instead of creating an order when the box is not ticked", () => {
    clickBuy();
    expect(dialog().open).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates the order and opens checkout after agreeing in the dialog", async () => {
    clickBuy();
    fireEvent.click(screen.getByText("Đồng ý và tiếp tục"));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/upgrade/checkout?orderId=42"));
    expect(dialog().open).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not create an order when the dialog is dismissed", () => {
    clickBuy();
    fireEvent.click(screen.getByText("Để sau"));
    expect(dialog().open).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skips the dialog when the box is already ticked", async () => {
    fireEvent.click(screen.getByRole("checkbox"));
    clickBuy();
    expect(dialog().open).toBe(false);
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/upgrade/checkout?orderId=42"));
  });

  it("asks logged-out parents to log in before asking for consent", () => {
    cleanup();
    mocks.user.current = null;
    render(<UpgradeActionButton planCode="lifetime" priceFormatted="299.000" colorDef="orange" />);
    clickBuy();
    expect(mocks.showPaywall).toHaveBeenCalledWith("login", "/upgrade");
    expect(dialog().open).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
