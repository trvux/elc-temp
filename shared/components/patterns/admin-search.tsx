"use client";

import { CornerDownLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { adminSearchAction } from "@/modules/dashboard/presentation/search-actions";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/components/ui/command";
import { Kbd } from "@/shared/components/ui/kbd";
import { SidebarMenuButton } from "@/shared/components/ui/sidebar";
import { Spinner } from "@/shared/components/ui/spinner";
import {
  KIND_ICON,
  KIND_LABEL,
  hitHref,
  matchPages,
  splitMatch,
  type SearchHit,
  type SearchKind,
} from "@/shared/lib/admin-nav";

const KIND_ORDER: SearchKind[] = ["inquiry", "product", "category", "brand", "project", "service", "news"];

function Highlight({ text, query }: { text: string; query: string }) {
  return (
    <>
      {splitMatch(text, query).map((p, i) =>
        p.hit ? (
          <mark key={i} className="rounded-sm bg-accent-orange/20 text-foreground">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

/** Nút mở tìm kiếm trong Sidebar: pill nền ink 5%, chữ xám, ⌘K bên phải. Thu gọn chỉ còn kính lúp. */
export function AdminSearchTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <SidebarMenuButton
      tooltip="Tìm kiếm (⌘K)"
      onClick={onOpen}
      aria-keyshortcuts="Meta+K Control+K"
      data-admin-search-trigger=""
      className="rounded-full bg-muted ring-1 ring-transparent hover:bg-accent hover:ring-border"
    >
      <Search />
      <span>Tìm kiếm</span>
      <Kbd className="ml-auto hidden bg-transparent md:inline-flex group-data-[collapsible=icon]:hidden">⌘K</Kbd>
    </SidebarMenuButton>
  );
}

/**
 * Hộp tìm ⌘K (cơ chế tìm của Rex docs): gõ là lọc, mục đầu chọn sẵn, ↑↓ chọn, rê chuột = chọn,
 * Enter đi tới, Esc đóng và trả focus về nút. Trang quản trị lọc ngay; nội dung hỏi server sau 200ms.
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

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Gõ là lọc: trang quản trị lọc ngay khi render; nội dung hỏi server sau 200ms ngừng gõ, bỏ kết quả cũ về muộn.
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
    if (!next) {
      onQuery("");
      // Như Rex: Esc trả focus về nút Tìm kiếm (nếu nút đang hiện, tức không nằm trong Sheet đã đóng).
      setTimeout(() => {
        const btn = document.querySelector<HTMLElement>("[data-admin-search-trigger]");
        if (btn?.offsetParent) btn.focus();
      }, 0);
    }
  };

  const go = (href: string) => {
    changeOpen(false);
    router.push(href);
  };

  const pages = matchPages(query, role);
  const q = query.trim();
  const itemClass =
    "gap-3 rounded-xl! px-3 py-2.5 data-selected:bg-accent-orange/10";

  return (
    <CommandDialog
      open={open}
      onOpenChange={changeOpen}
      title="Tìm kiếm"
      description="Tìm trang quản trị và nội dung"
      className="top-24 rounded-2xl! shadow-xl sm:max-w-lg"
    >
      <Command shouldFilter={false} className="rounded-2xl! p-0">
        <CommandInput variant="lg" value={query} onValueChange={onQuery} placeholder="Tìm kiếm" />
        {q && (
          <CommandList className="max-h-144 p-2">
            {!pending && (
              <CommandEmpty className="py-6 text-xs text-muted-foreground">
                Không có kết quả cho <q className="italic">{q}</q>
              </CommandEmpty>
            )}
            {pages.length > 0 && (
              <CommandGroup heading="Trang quản trị">
                {pages.map((p) => (
                  <CommandItem key={p.href} value={`page:${p.href}`} onSelect={() => go(p.href)} className={itemClass}>
                    <p.icon className="text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">
                      <Highlight text={p.label} query={q} />
                    </span>
                    {p.group && <span className="shrink-0 text-xs text-muted-foreground">{p.group}</span>}
                    <CornerDownLeft aria-hidden className="invisible text-muted-foreground group-data-selected/command-item:visible" />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {KIND_ORDER.map((kind) => {
              const rows = hits.filter((h) => h.kind === kind);
              if (rows.length === 0) return null;
              const Icon = KIND_ICON[kind];
              return (
                <CommandGroup key={kind} heading={KIND_LABEL[kind]}>
                  {rows.map((h) => (
                    <CommandItem
                      key={`${kind}:${h.id}`}
                      value={`${kind}:${h.id}`}
                      onSelect={() => go(hitHref(h))}
                      className={itemClass}
                    >
                      <Icon className="text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate">
                        <Highlight text={h.title} query={q} />
                      </span>
                      {h.meta && <span className="shrink-0 font-mono text-xs text-muted-foreground">{h.meta}</span>}
                      <CornerDownLeft aria-hidden className="invisible text-muted-foreground group-data-selected/command-item:visible" />
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
            {pending && (
              <p role="status" className="flex items-center gap-2 px-3 py-2.5 text-xs text-muted-foreground">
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
