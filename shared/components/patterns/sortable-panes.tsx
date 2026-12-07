"use client";

import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { move } from "@dnd-kit/helpers";
import { GripHorizontal } from "lucide-react";
import { useState } from "react";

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

const SPAN = {
  1: "",
  2: "min-[56rem]:col-span-2",
  3: "min-[56rem]:col-span-3",
} as const;

/**
 * Lưới pane kéo thả đổi chỗ. Kéo bằng nút ở mép trên pane (chuột, chạm, hoặc bàn phím: Tab tới nút, Space để nhấc,
 * mũi tên để di, Space để thả, Esc để huỷ). Thứ tự lưu vào cookie để server vẽ đúng ngay lần tải sau, không nhảy bố cục.
 * `grid-flow-dense` lấp chỗ trống khi pane rộng hẹp xen nhau.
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
  const visible = order.filter((id) => byId.has(id));
  return (
    <DragDropProvider
      onDragEnd={(event) => {
        if (event.canceled) return;
        setOrder((prev) => {
          const next = move(prev, event);
          document.cookie = `${cookieName}=${next.join(",")}; path=/admin; max-age=31536000; samesite=lax`;
          return next;
        });
      }}
    >
      <div className="grid min-w-0 grid-flow-dense gap-1.5 min-[56rem]:grid-cols-3">
        {visible.map((id) => {
          const item = byId.get(id)!;
          return (
            <SortableCell key={id} item={item} index={order.indexOf(id)} />
          );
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

function SortableCell({
  item,
  index,
}: {
  item: SortablePaneItem;
  index: number;
}) {
  const { ref, handleRef, isDragging } = useSortable({ id: item.id, index });
  return (
    <div
      ref={ref}
      className={cn(
        "group relative grid min-w-0",
        SPAN[item.span],
        isDragging && "z-10 opacity-80",
      )}
    >
      {item.node}
      <button
        ref={handleRef}
        type="button"
        aria-label={`Kéo để đổi chỗ pane ${item.title}`}
        className={cn(
          "absolute top-1 left-1/2 flex h-5 w-10 -translate-x-1/2 cursor-grab items-center justify-center rounded-full text-muted-foreground",
          "opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100 active:cursor-grabbing",
          "pointer-coarse:opacity-100",
          isDragging && "opacity-100",
        )}
      >
        <GripHorizontal aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
