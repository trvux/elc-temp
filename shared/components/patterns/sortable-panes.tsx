"use client";

import { Feedback } from "@dnd-kit/dom";
import { DragDropProvider, useDraggable, useDroppable } from "@dnd-kit/react";
import { GripHorizontal } from "lucide-react";
import { useState } from "react";

import { swapPanes } from "@/modules/dashboard/application/paneOrder";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type SortablePaneItem = {
  id: string;
  /** Tên pane, đọc cho nút kéo ("Kéo pane Cần xử lý"). */
  title: string;
  /** Số cột chiếm trên màn rộng (lưới 3 cột từ 56rem). Màn hẹp luôn 1 cột. */
  span: 1 | 2 | 3;
  node: React.ReactNode;
};

const SPAN = { 1: "", 2: "min-[56rem]:col-span-2", 3: "min-[56rem]:col-span-3" } as const;

/**
 * Lưới pane kéo thả đổi chỗ. Trong lúc kéo lưới ĐỨNG YÊN (không xếp lại liên tục, vì pane rộng hẹp khác nhau
 * làm cả lưới chảy và nhảy): pane gốc mờ tại chỗ, bản sao theo con trỏ, pane đang trỏ vào hiện viền + "Thả để đổi chỗ".
 * Thả thì hai pane đổi chỗ cho nhau. Bàn phím: Tab tới nút kéo, Space nhấc, mũi tên di, Space thả, Esc huỷ.
 * Thứ tự lưu cookie để server vẽ đúng ngay lần tải sau.
 */
export function SortablePanes({
  items,
  initialOrder,
  defaultOrder,
  cookieName,
}: {
  items: SortablePaneItem[];
  initialOrder: string[];
  defaultOrder: string[];
  cookieName: string;
}) {
  const [order, setOrder] = useState(initialOrder);
  const changed = order.join(",") !== defaultOrder.join(",");
  const byId = new Map(items.map((i) => [i.id, i]));
  const save = (next: string[]) => {
    document.cookie = `${cookieName}=${next.join(",")}; path=/admin; max-age=31536000; samesite=lax`;
    setOrder(next);
  };
  return (
    <DragDropProvider
      onDragEnd={(event) => {
        const { source, target } = event.operation;
        if (event.canceled || !source || !target) return;
        save(swapPanes(order, String(source.id), String(target.id)));
      }}
    >
      <div className="grid min-w-0 grid-flow-dense gap-1.5 min-[56rem]:grid-cols-3">
        {order.map((id) => {
          const item = byId.get(id);
          return item ? <PaneCell key={id} item={item} /> : null;
        })}
      </div>
      {changed && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              document.cookie = `${cookieName}=; path=/admin; max-age=0`;
              setOrder(defaultOrder);
            }}
          >
            Bố cục mặc định
          </Button>
        </div>
      )}
    </DragDropProvider>
  );
}

function PaneCell({ item }: { item: SortablePaneItem }) {
  const drop = useDroppable({ id: item.id });
  const drag = useDraggable({
    id: item.id,
    plugins: [Feedback.configure({ feedback: "clone" })],
  });
  const target = drop.isDropTarget && !drag.isDragSource;
  return (
    <div ref={drop.ref} className={cn("relative grid min-w-0", SPAN[item.span])}>
      <div
        ref={drag.ref}
        className={cn("group relative grid min-w-0 transition-opacity", drag.isDragSource && "opacity-40")}
      >
        {item.node}
        <button
          ref={drag.handleRef}
          type="button"
          aria-label={`Kéo để đổi chỗ pane ${item.title}`}
          className={cn(
            "absolute top-1 left-1/2 flex h-5 w-10 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground",
            "opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100 active:cursor-grabbing",
            "pointer-coarse:opacity-100",
          )}
        >
          <GripHorizontal aria-hidden="true" className="size-4" />
        </button>
      </div>
      {target && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-background/70 ring-2 ring-ring"
        >
          <span className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">Thả để đổi chỗ</span>
        </div>
      )}
    </div>
  );
}
