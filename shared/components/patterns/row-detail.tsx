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
} from "@/shared/components/ui/drawer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import { useIsMobile } from "@/shared/hooks/use-mobile";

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
  const close = () => setOpen(false);

  const body = (
    <div
      ref={bodyRef}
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
