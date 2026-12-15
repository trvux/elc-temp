"use client"
// Tìm kiếm ở header public (elc-temp#245): pill 32px "Tìm mã model ⌘K" → bấm thì biến hình thành hộp giữa màn hình, cùng cơ chế với ô Search ở sidebar admin
// (useSearchMorph, CommandDialog). ⌘K/Ctrl+K mở ở mọi trang có header. Điện thoại: nút trong menu gọi openPublicSearch() để mở cùng hộp.
import { Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { markSearchIntent } from "@/modules/event/domain/search-intent"
import { publicSearchAction } from "@/modules/catalog/presentation/public-search-actions"
import { GROUP_CLASS, ResultItem, useSearchMorph } from "@/shared/components/rex/patterns/admin-search"
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/shared/components/rex/ui/command"
import { Spinner } from "@/shared/components/rex/ui/spinner"
import { PUBLIC_KIND_LABEL, PUBLIC_KIND_ORDER, searchAllHref, type PublicSearchHit } from "@/shared/lib/public-search"

const TRIGGER = "[data-public-search-trigger]"
const OPEN_EVENT = "public-search:open"

/** Mở hộp tìm từ nơi khác (nút trong menu điện thoại). */
export function openPublicSearch() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

export function PublicSearch() {
  const router = useRouter()
  const [open, setOpen] = useSearchMorph(TRIGGER)
  const [query, setQuery] = useState("")
  const [hits, setHits] = useState<PublicSearchHit[]>([])
  const [pending, setPending] = useState(false)
  const latest = useRef("")
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen(!open)
      }
    }
    const onOpen = () => setOpen(true)
    document.addEventListener("keydown", onKey)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener(OPEN_EVENT, onOpen) }
  }, [open, setOpen])

  const onQuery = (value: string) => {
    setQuery(value)
    clearTimeout(timer.current)
    const q = value.trim()
    latest.current = q
    if (q.length < 2) { setHits([]); setPending(false); return }
    setPending(true)
    timer.current = setTimeout(async () => {
      let rows: PublicSearchHit[] = []
      try { rows = await publicSearchAction(q) } catch { /* lỗi mạng: vẫn còn dòng "Xem tất cả kết quả" */ }
      if (latest.current !== q) return
      setHits(rows)
      setPending(false)
    }, 200)
  }

  const changeOpen = (next: boolean) => {
    setOpen(next)
    if (!next) onQuery("")
  }
  const go = (href: string) => { changeOpen(false); router.push(href) }

  const q = query.trim()
  return (
    <>
      <button
        type="button"
        onClick={() => changeOpen(true)}
        aria-keyshortcuts="Meta+K Control+K"
        data-public-search-trigger=""
        className={`search-pill hidden h-8 w-44 items-center gap-2 rounded-full px-2.5 text-left text-sm text-faint hover:text-faint focus-visible:ring-0 lg:flex ${open ? "invisible" : ""}`}
      >
        <Search aria-hidden className="size-3.5 shrink-0 text-faint" />
        <span className="truncate">Tìm mã model</span>
        <span aria-hidden className="ml-auto text-sm text-faint">⌘K</span>
      </button>
      <CommandDialog
        open={open}
        onOpenChange={changeOpen}
        title="Tìm kiếm"
        description="Tìm sản phẩm theo mã model hoặc tên, và nội dung trên trang"
        className="top-24 gap-0 rounded-2xl! bg-popover shadow-search ring-0 sm:max-w-lg data-open:animate-none data-closed:animate-none"
      >
        <Command shouldFilter={false} className="rounded-2xl! bg-transparent p-0">
          <CommandInput variant="lg" value={query} onValueChange={onQuery} placeholder="Tìm mã model hoặc tên" />
          {q.length >= 2 && (
            <CommandList className="max-h-144 overscroll-contain border-t px-2 pt-1 pb-2">
              {!pending && hits.length === 0 && (
                <CommandEmpty className="py-6 text-sm text-muted-foreground">Không có kết quả cho <q className="italic">{q}</q></CommandEmpty>
              )}
              {PUBLIC_KIND_ORDER.map((kind) => {
                const rows = hits.filter((h) => h.kind === kind)
                if (rows.length === 0) return null
                return (
                  <CommandGroup key={kind} heading={PUBLIC_KIND_LABEL[kind]} className={GROUP_CLASS}>
                    {rows.map((h) => (
                      <ResultItem key={`${kind}:${h.id}`} value={`${kind}:${h.id}`} title={h.title} sub={h.meta} query={q} onSelect={() => go(h.path)} />
                    ))}
                  </CommandGroup>
                )
              })}
              {pending && (
                <p role="status" className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground"><Spinner className="size-3" />Đang tìm…</p>
              )}
              <CommandGroup className="p-0 pt-2">
                <CommandItem value="all" onSelect={() => { markSearchIntent(q); go(searchAllHref(q)) }} className="gap-3 rounded-md! px-3 py-2.5 data-selected:bg-accent-orange/10">
                  <span className="min-w-0 flex-1 truncate text-base">Xem tất cả kết quả cho “{q}”</span>
                  <span aria-hidden className="invisible shrink-0 text-xs text-faint group-data-selected/command-item:visible">↵</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          )}
        </Command>
      </CommandDialog>
    </>
  )
}
