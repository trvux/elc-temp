"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/shared/components/rex/ui/input-group";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/shared/components/rex/ui/toggle-group";

import { userListHref, type UserFilter, type UserListParams, type UserListView } from "../../application/userList";

const ALL = "all";
const CHIP =
  "h-8 rounded-full px-3.5 font-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/** Thanh lọc người dùng: chip theo vai trò và "Đã khoá" (kèm số đếm), ô tìm tên/email. Mọi thay đổi ghi lên URL. */
export function UserFilters({ params, counts }: { params: UserListParams; counts: UserListView["counts"] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.q);
  const [syncedQ, setSyncedQ] = useState(params.q);
  if (params.q !== syncedQ) {
    setSyncedQ(params.q);
    setQ(params.q);
  }

  useEffect(() => {
    const term = q.trim();
    if (term === params.q) return;
    const t = setTimeout(() => startTransition(() => router.replace(userListHref(params, { q: term }), { scroll: false })), 300);
    return () => clearTimeout(t);
  }, [q, params, router]);

  const options = [
    { value: ALL, label: "Tất cả", count: counts.all },
    { value: "admin", label: "Quản trị", count: counts.admin },
    { value: "user", label: "Nhân viên", count: counts.user },
    { value: "member", label: "Thành viên", count: counts.member },
    { value: "locked", label: "Đã khoá", count: counts.locked },
  ];

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <ToggleGroup
        aria-label="Lọc theo vai trò"
        value={[params.filter ?? ALL]}
        onValueChange={(v: string[]) => {
          if (!v[0]) return;
          startTransition(() => router.push(userListHref(params, { filter: v[0] === ALL ? null : (v[0] as UserFilter) }), { scroll: false }));
        }}
        spacing={2}
        className="flex-wrap"
      >
        {options.map((o) => (
          <ToggleGroupItem key={o.value} value={o.value} size="sm" className={CHIP}>
            {o.label}
            <span className="font-mono text-xs tabular-nums opacity-60">{o.count}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div role="search" className="@xl:max-w-80">
        <InputGroup>
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon aria-hidden />}</InputGroupAddon>
          <InputGroupInput
            type="search"
            inputMode="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm tên, email"
            aria-label="Tìm người dùng theo tên hoặc email"
          />
          {q && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Xoá từ khoá" onClick={() => setQ("")}>
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
      </div>
    </div>
  );
}
