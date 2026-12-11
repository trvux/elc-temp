"use client";

import {
  DragDropProvider,
  DragOverlay,
  useDraggable,
  useDroppable,
} from "@dnd-kit/react";
import { GripHorizontal } from "lucide-react";
import { useRef, useState } from "react";

import {
  slotSpans,
  swapPanes,
} from "@/modules/dashboard/application/paneOrder";
import { Button } from "@/shared/components/rex/ui/button";
import { cn } from "@/shared/lib/utils";

type Span = 1 | 2 | 3;

export type SortablePaneItem = {
  id: string;
  /** Tên pane, đọc cho nút kéo ("Kéo pane Cần xử lý"). */
  title: string;
  /** Khổ của pane ở vị trí mặc định (số cột trên lưới 3 cột từ 56rem). Kéo sang ô khác thì nhận khổ ô đó. */
  span: Span;
  node: React.ReactNode;
};

const SPAN = {
  1: "",
  2: "min-[56rem]:col-span-2",
  3: "min-[56rem]:col-span-3",
} as const;

/**
 * Lưới pane kéo thả đổi chỗ. Trong lúc kéo lưới ĐỨNG YÊN (không xếp lại liên tục, vì pane rộng hẹp khác nhau
 * làm cả lưới chảy và nhảy): pane gốc mờ tại chỗ, BẢN THU NHỎ của chính pane (1/2) treo dưới con trỏ,
 * pane đang trỏ vào hiện viền + nhãn "Thả để đổi chỗ" ở mép trên (bản thu nhỏ treo bên dưới nên không che nhãn).
 * Bố cục là khung ô cố định (`slotSpans`): pane thả vào ô nào nhận khổ ô đó. Lưới luôn kín, thứ tự DOM = thứ tự nhìn.
 * Nội dung pane phải chịu được mọi khổ: dùng container query (`@container` trên ô), không dùng breakpoint màn hình.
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
  const slots = slotSpans(defaultOrder, (id) => byId.get(id)?.span);
  const visible = order.filter((id) => byId.has(id));
  // Bề rộng thật của pane lúc nhấc lên, để bản thu nhỏ giữ đúng tỷ lệ (chữ xuống dòng như bản gốc).
  const width = useRef(0);
  const save = (next: string[]) => {
    document.cookie = `${cookieName}=${next.join(",")}; path=/admin; max-age=31536000; samesite=lax`;
    setOrder(next);
  };
  return (
    <DragDropProvider
      onDragStart={(event) => {
        const id = String(event.operation.source?.id ?? "");
        width.current = document.querySelector(`[data-pane-id="${id}"]`)?.getBoundingClientRect().width ?? 0;
      }}
      onDragEnd={(event) => {
        const { source, target } = event.operation;
        if (event.canceled || !source || !target) return;
        save(swapPanes(order, String(source.id), String(target.id)));
      }}
    >
      <div className="grid min-w-0 gap-1.5 min-[56rem]:grid-cols-3">
        {visible.map((id, i) => (
          <PaneCell key={id} item={byId.get(id)!} span={slots[i] ?? 1} />
        ))}
      </div>
      {/* dnd-kit ép khung overlay bằng đúng cỡ nút kéo (40×20) nằm dưới con trỏ. Bản thu nhỏ treo từ giữa mép trên
          của khung đó: con trỏ ở đúng chỗ nút kéo của pane, như đang cầm pane bằng nút. */}
      <DragOverlay dropAnimation={null}>
        {(source) => (
          <div
            aria-hidden="true"
            inert
            className="pointer-events-none absolute top-0 left-1/2 origin-top -translate-x-1/2 scale-50 cursor-grabbing rounded-xl opacity-90 shadow-2xl ring-1 ring-border"
            style={{ width: width.current || undefined }}
          >
            {byId.get(String(source.id))?.node}
          </div>
        )}
      </DragOverlay>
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

function PaneCell({ item, span }: { item: SortablePaneItem; span: Span }) {
  const { ref: dropRef, isDropTarget } = useDroppable({ id: item.id });
  // Phần kéo là chính nút nhỏ (không phải cả pane), nên thẻ kéo hiện ngay dưới con trỏ.
  const { ref: dragRef, isDragSource } = useDraggable({ id: item.id });
  const target = isDropTarget && !isDragSource;
  return (
    <div ref={dropRef} data-pane-id={item.id} className={cn("relative grid min-w-0", SPAN[span])}>
      <div
        className={cn(
          "group @container relative grid min-w-0 transition-opacity",
          isDragSource && "opacity-40",
        )}
      >
        {item.node}
        <button
          ref={dragRef}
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
          className="pointer-events-none absolute inset-0 flex items-start justify-center rounded-xl bg-background/70 pt-6 ring-2 ring-ring"
        >
          <span className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">
            Thả để đổi chỗ
          </span>
        </div>
      )}
    </div>
  );
}
