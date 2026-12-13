"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { adminSearchAction } from "@/modules/dashboard/presentation/search-actions";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/components/rex/ui/command";
import { SidebarMenuButton } from "@/shared/components/rex/ui/sidebar";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import {
  KIND_LABEL,
  hitHref,
  matchPages,
  splitMatch,
  type SearchHit,
  type SearchKind,
} from "@/shared/lib/admin-nav";

const KIND_ORDER: SearchKind[] = ["inquiry", "product", "category", "brand", "project", "service", "news"];
const TRIGGER = "[data-admin-search-trigger]";
const POPUP = "[data-slot=dialog-content]";

/**
 * Mở/đóng hộp tìm như Rex: nút Search "biến hình" thành hộp (View Transition tên "search", 0.28s)
 * và ẩn đi khi hộp mở. Trình duyệt không hỗ trợ, nút đang khuất (Sheet điện thoại) hoặc bật giảm
 * chuyển động thì mở thẳng.
 */
export function useSearchMorph(triggerSelector: string = TRIGGER) {
  const [open, setOpenState] = useState(false);

  const setOpen = useCallback((next: boolean) => {
    // Có hai nút mở (Sidebar và thanh trên ở màn hẹp): lấy nút đang hiện.
    const trigger = [...document.querySelectorAll<HTMLElement>(triggerSelector)].find((el) => el.offsetParent) ?? null;
    const canMorph =
      "startViewTransition" in document &&
      !!trigger?.offsetParent &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const focusTrigger = () => {
      if (!next && trigger?.offsetParent) trigger.focus();
    };

    if (!canMorph || !trigger) {
      flushSync(() => setOpenState(next));
      if (next) document.querySelector<HTMLInputElement>(`${POPUP} [cmdk-input]`)?.focus();
      setTimeout(focusTrigger, 0);
      return;
    }

    if (next) {
      // Phím gõ trước khi ô nhập kịp hiện (giữa ⌘K và lúc chuyển cảnh chạy) được giữ lại rồi điền vào ô.
      let typed = "";
      const hold = (e: KeyboardEvent) => {
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
          e.preventDefault();
          typed += e.key;
        }
      };
      window.addEventListener("keydown", hold, true);
      trigger.style.viewTransitionName = "search";
      const t = document.startViewTransition(() => {
        trigger.style.viewTransitionName = "";
        flushSync(() => setOpenState(true));
        const popup = document.querySelector<HTMLElement>(POPUP);
        if (popup) popup.style.viewTransitionName = "search";
        window.removeEventListener("keydown", hold, true);
        const input = popup?.querySelector<HTMLInputElement>("[cmdk-input]");
        input?.focus();
        if (input && typed) {
          // Ô nhập do React điều khiển: đặt giá trị qua setter gốc rồi phát sự kiện input để React nhận.
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, typed);
          input.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
      t.finished.finally(() => {
        const popup = document.querySelector<HTMLElement>(POPUP);
        if (popup) popup.style.viewTransitionName = "";
      });
    } else {
      const popup = document.querySelector<HTMLElement>(POPUP);
      if (popup) popup.style.viewTransitionName = "search";
      const t = document.startViewTransition(() => {
        if (popup) {
          popup.style.viewTransitionName = "";
          popup.style.visibility = "hidden";
        }
        flushSync(() => setOpenState(false));
        trigger.style.viewTransitionName = "search";
      });
      t.finished.finally(() => {
        trigger.style.viewTransitionName = "";
        focusTrigger();
      });
    }
  }, [triggerSelector]);

  return [open, setOpen] as const;
}

export function Highlight({ text, query, tone }: { text: string; query: string; tone: "title" | "sub" }) {
  return (
    <>
      {splitMatch(text, query).map((p, i) =>
        !p.hit ? (
          <span key={i}>{p.text}</span>
        ) : tone === "title" ? (
          // Tiêu đề: nền cam 20%, bo nhỏ (Rex).
          <mark key={i} className="rounded-xs bg-accent-orange/20 px-px text-foreground">
            {p.text}
          </mark>
        ) : (
          // Dòng phụ: chỉ đậm màu chữ, không nền (Rex).
          <mark key={i} className="bg-transparent text-foreground">
            {p.text}
          </mark>
        ),
      )}
    </>
  );
}

/** Nút Search ở Sidebar kiểu Rex: pill nền giấy, viền chuyển dần, chữ xám nhạt, ⌘K. Ẩn khi hộp đang mở. */
export function AdminSearchTrigger({ onOpen, hidden }: { onOpen: () => void; hidden: boolean }) {
  return (
    <SidebarMenuButton
      tooltip="Tìm kiếm (⌘K)"
      onClick={onOpen}
      aria-keyshortcuts="Meta+K Control+K"
      data-admin-search-trigger=""
      className={`search-pill h-8 gap-2 rounded-full px-2.5 text-faint hover:text-faint focus-visible:ring-0 active:bg-transparent group-data-[collapsible=icon]:justify-center ${hidden ? "invisible" : ""}`}
    >
      <Search className="size-3.5! text-faint" />
      <span className="group-data-[collapsible=icon]:hidden">Tìm kiếm</span>
      <span aria-hidden className="ml-auto hidden text-sm text-faint md:inline group-data-[collapsible=icon]:hidden">
        ⌘K
      </span>
    </SidebarMenuButton>
  );
}

export function ResultItem({
  value,
  title,
  sub,
  query,
  onSelect,
}: {
  value: string;
  title: string;
  sub?: string | null;
  query: string;
  onSelect: () => void;
}) {
  return (
    <CommandItem
      value={value}
      onSelect={onSelect}
      className="items-start gap-3 rounded-md! px-3 py-2.5 data-selected:bg-accent-orange/10"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base">
          <Highlight text={title} query={query} tone="title" />
        </span>
        {sub && (
          <span className="line-clamp-2 text-sm text-muted-foreground">
            <Highlight text={sub} query={query} tone="sub" />
          </span>
        )}
      </span>
      <span aria-hidden className="invisible mt-1 shrink-0 text-xs text-faint group-data-selected/command-item:visible">
        ↵
      </span>
    </CommandItem>
  );
}

export const GROUP_CLASS =
  "p-0 pt-2 **:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-normal **:[[cmdk-group-heading]]:text-faint";

/**
 * Hộp tìm ⌘K (cơ chế tìm của Rex docs): ô trống = chỉ một pill; gõ là lọc, mục đầu chọn sẵn,
 * ↑↓ chọn, rê chuột = chọn, Enter đi tới, Esc đóng và trả focus về nút.
 * Trang quản trị lọc ngay; nội dung hỏi server sau 200ms ngừng gõ.
 */
export function AdminSearchDialog({
  open,
  onOpenChange,
  role,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [pending, setPending] = useState(false);
  const latest = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const onQuery = (value: string) => {
    setQuery(value);
    clearTimeout(timer.current);
    const q = value.trim();
    latest.current = q;
    if (q.length < 2) {
      setHits([]);
      setPending(false);
      return;
    }
    setPending(true);
    timer.current = setTimeout(async () => {
      const rows = await adminSearchAction(q);
      if (latest.current !== q) return;
      setHits(rows);
      setPending(false);
    }, 200);
  };

  const changeOpen = (next: boolean) => {
    onOpenChange(next);
    if (!next) onQuery("");
  };

  const go = (href: string) => {
    changeOpen(false);
    router.push(href);
  };

  const q = query.trim();
  const pages = matchPages(query, role);

  return (
    <CommandDialog
      open={open}
      onOpenChange={changeOpen}
      title="Tìm kiếm"
      description="Tìm trang quản trị và nội dung"
      className="top-24 gap-0 rounded-2xl! bg-popover shadow-search ring-0 sm:max-w-lg data-open:animate-none data-closed:animate-none"
    >
      <Command shouldFilter={false} className="rounded-2xl! bg-transparent p-0">
        <CommandInput variant="lg" value={query} onValueChange={onQuery} placeholder="Tìm kiếm" />
        {q && (
          <CommandList className="max-h-144 overscroll-contain border-t px-2 pt-1 pb-2">
            {!pending && (
              <CommandEmpty className="py-6 text-sm text-muted-foreground">
                Không có kết quả cho <q className="italic">{q}</q>
              </CommandEmpty>
            )}
            {pages.length > 0 && (
              <CommandGroup heading="Trang quản trị" className={GROUP_CLASS}>
                {pages.map((p) => (
                  <ResultItem
                    key={p.href}
                    value={`page:${p.href}`}
                    title={p.label}
                    sub={p.group}
                    query={q}
                    onSelect={() => go(p.href)}
                  />
                ))}
              </CommandGroup>
            )}
            {KIND_ORDER.map((kind) => {
              const rows = hits.filter((h) => h.kind === kind);
              if (rows.length === 0) return null;
              return (
                <CommandGroup key={kind} heading={KIND_LABEL[kind]} className={GROUP_CLASS}>
                  {rows.map((h) => (
                    <ResultItem
                      key={`${kind}:${h.id}`}
                      value={`${kind}:${h.id}`}
                      title={h.title}
                      sub={h.meta}
                      query={q}
                      onSelect={() => go(hitHref(h))}
                    />
                  ))}
                </CommandGroup>
              );
            })}
            {pending && (
              <p role="status" className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground">
                <Spinner className="size-3" />
                Đang tìm nội dung…
              </p>
            )}
          </CommandList>
        )}
      </Command>
    </CommandDialog>
  );
}
