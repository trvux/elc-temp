"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/shared/components/rex/ui/drawer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/rex/ui/sheet";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { revealOffset } from "@/shared/lib/reveal-offset";

/**
 * Chi tiết một dòng của bảng admin, mở theo `?id=` (luật chon-component): `Sheet` bên phải trên
 * máy tính, `Drawer` từ dưới có thanh kéo trên điện thoại. Đóng xong thì về `closeHref` (giữ bộ lọc).
 *
 * - Dựng ở trạng thái đóng rồi mở ở khung hình kế, để có hiệu ứng trượt vào (dựng sẵn mở thì
 *   Base UI bỏ qua hiệu ứng). Trang gọi đặt `key` theo id: lưu xong không trượt lại.
 * - Mở ra thì focus vào thân (cuộn được bằng phím), không vào nút đầu để Enter không lỡ tay.
 * - `actions` nhận hàm `close` để nút "Đóng"/xong việc đóng có hiệu ứng.
 */
export function RowDetail({
  title,
  description,
  header,
  children,
  actions,
  closeHref,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Phần dưới tiêu đề trong đầu khung (nhãn, nút làm ngay). */
  header?: React.ReactNode;
  children: React.ReactNode;
  actions: (close: () => void) => React.ReactNode;
  closeHref: string;
}) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null);
  const close = () => setOpen(false);

  // Bàn phím ảo (điện thoại): giữ ô đang gõ, kèm nhãn và dòng mô tả của nó, nằm trong vùng thấy
  // của thân khung. Cuộn tức thì, chạy lại mỗi khi bàn phím đổi cỡ (visualViewport resize);
  // cuộn mượt bị WebKit huỷ giữa chừng khi bàn phím đang trượt lên.
  useEffect(() => {
    const body = scrollEl;
    if (!body) return;
    const vv = window.visualViewport;
    const reveal = () => {
      const el = document.activeElement;
      if (!(el instanceof HTMLElement) || !body.contains(el) || !el.matches("input, textarea")) {
        return;
      }
      const field = el.closest<HTMLElement>("[data-slot=field]") ?? el;
      // Máy chỉ co vùng nhìn (bàn phím đè lên trang, không làm trang co lại): cắt vùng thấy
      // theo visualViewport, để chạy đúng trên cả hai kiểu máy.
      const rect = body.getBoundingClientRect();
      const box = {
        top: Math.max(rect.top, vv?.offsetTop ?? -Infinity),
        bottom: Math.min(rect.bottom, vv ? vv.offsetTop + vv.height : Infinity),
      };
      const f = field.getBoundingClientRect();
      const e = el.getBoundingClientRect();
      // Cả ô Field (nhãn + ô + mô tả) nếu vừa; không vừa thì riêng ô nhập.
      const target = f.height <= box.bottom - box.top - 32 ? f : e;
      body.scrollTop += revealOffset(box, target, 16);
    };
    const timers: number[] = [];
    const onFocus = () => {
      reveal();
      // Bàn phím trượt lên mất ~300ms; đo lại khi đã yên.
      timers.push(window.setTimeout(reveal, 120), window.setTimeout(reveal, 400));
    };
    body.addEventListener("focusin", onFocus);
    vv?.addEventListener("resize", reveal);
    return () => {
      body.removeEventListener("focusin", onFocus);
      vv?.removeEventListener("resize", reveal);
      timers.forEach(clearTimeout);
    };
  }, [scrollEl]);

  const body = (
    <div
      ref={(el) => {
        bodyRef.current = el;
        setScrollEl(el);
      }}
      tabIndex={-1}
      className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-6 py-6 outline-none"
    >
      {children}
    </div>
  );

  const rootProps = {
    open,
    onOpenChange: (next: boolean) => !next && close(),
    onOpenChangeComplete: (next: boolean) => {
      if (!next) router.push(closeHref, { scroll: false });
    },
  };

  if (mobile) {
    return (
      <Drawer {...rootProps} swipeDirection="down" showSwipeHandle>
        <DrawerContent initialFocus={bodyRef} className="@container">
          <DrawerHeader className="gap-1 border-b px-6 pt-2 pb-5 group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle className="text-xl font-normal tracking-tight">{title}</DrawerTitle>
            {description && (
              <DrawerDescription className="font-mono text-xs">{description}</DrawerDescription>
            )}
            {header}
          </DrawerHeader>
          {body}
          <DrawerFooter className="flex-row gap-2 border-t px-6 py-4">{actions(close)}</DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet {...rootProps}>
      <SheetContent initialFocus={bodyRef} className="@container gap-0 data-[side=right]:sm:max-w-md">
        <SheetHeader className="gap-1 border-b p-6 pb-5">
          <SheetTitle className="pr-8 text-xl font-normal tracking-tight">{title}</SheetTitle>
          {description && (
            <SheetDescription className="font-mono text-xs">{description}</SheetDescription>
          )}
          {header}
        </SheetHeader>
        {body}
        <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">
          {actions(close)}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
