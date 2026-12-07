"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { AdminDialog } from "@/shared/components/organisms/layout/admin/admin-dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { ButtonGroup } from "@/shared/components/ui/button-group";
import { DataTable } from "@/shared/components/ui/data-table";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";

import {
  ENTITY_LABEL,
  LedgerPage,
  LedgerUrl,
  NOINDEX_LABEL,
  URL_STATUS_LABEL,
  UrlDecision,
  UrlStatus,
} from "../../domain/types";
import { createRedirectAction } from "../actions";
import { decideUrlAction, getUrlsAction } from "../url-actions";

const PAGE_SIZE = 50; // fixed by the API
const STATUSES = Object.keys(URL_STATUS_LABEL) as UrlStatus[];

type Tab = UrlStatus | "all" | "noindex";
type Action = UrlDecision | "redirect";
type Pending = { url: LedgerUrl; action: Action } | null;

const ACTION_TEXT: Record<Action, { button: string; title: string; confirm: string; done: string }> = {
  redirect: {
    button: "Chuyển tới…",
    title: "Chuyển hướng đường dẫn",
    confirm: "Tạo chuyển hướng",
    done: "Đã tạo chuyển hướng",
  },
  gone: { button: "Gỡ 410", title: "Gỡ hẳn đường dẫn này?", confirm: "Gỡ 410", done: "Đã ghi quyết định gỡ" },
  undo: { button: "Hoàn tác", title: "Hoàn tác quyết định gỡ?", confirm: "Hoàn tác", done: "Đã hoàn tác" },
};

// Mirrors the rules of the API, so a button never leads to a rejection.
function actionsFor(u: LedgerUrl): Action[] {
  const actions: Action[] = [];
  if (u.status === "undecided" || u.status === "gone") actions.push("redirect");
  if ((u.status === "undecided" || u.status === "draft") && !u.keepGone) actions.push("gone");
  if (u.status === "gone" || u.keepGone) actions.push("undo");
  return actions;
}

export function UrlLedger() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<Tab>("all");
  const [page, setPage] = useState(0);
  const [pending, setPending] = useState<Pending>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, error } = useQuery<LedgerPage, Error>({
    queryKey: ["urls", debouncedSearch, status, page],
    queryFn: async () => {
      const res = await getUrlsAction({
        q: debouncedSearch || undefined,
        status: status === "all" || status === "noindex" ? undefined : status,
        noindex: status === "noindex",
        page: page + 1,
      });
      if (res.error) throw new Error(res.error);
      return res.data;
    },
  });
  const counts = data?.counts ?? {};
  const total = data?.total ?? 0;
  const all = STATUSES.reduce((sum, s) => sum + (counts[s] ?? 0), 0);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const columns = useMemo<ColumnDef<LedgerUrl>[]>(
    () => [
      {
        accessorKey: "path",
        header: "Đường dẫn",
        cell: ({ row }) => <span className="type-mono break-all">{row.original.path}</span>,
      },
      {
        accessorKey: "status",
        header: "Trạng thái",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            <Badge variant={row.original.status === "gone" ? "destructive" : "secondary"}>
              {URL_STATUS_LABEL[row.original.status]}
            </Badge>
            {row.original.status === "draft" && row.original.keepGone && (
              <Badge variant="destructive">Gỡ nháp là 410</Badge>
            )}
          </div>
        ),
      },
      {
        accessorKey: "noindexReason",
        header: "Noindex",
        cell: ({ row }) => (row.original.noindexReason ? NOINDEX_LABEL[row.original.noindexReason] : "-"),
      },
      {
        accessorKey: "target",
        header: "Đích",
        cell: ({ row }) => <span className="type-mono break-all">{row.original.target || "-"}</span>,
      },
      {
        accessorKey: "entityTable",
        header: "Loại",
        cell: ({ row }) => ENTITY_LABEL[row.original.entityTable] ?? "-",
      },
      {
        accessorKey: "note",
        header: "Ghi chú",
        cell: ({ row }) => <span className="type-body-sm text-muted-foreground">{row.original.note || "-"}</span>,
      },
      {
        accessorKey: "changedAt",
        header: "Đổi lúc",
        cell: ({ row }) => (
          <span className="type-body-sm text-muted-foreground">
            {new Date(row.original.changedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <ButtonGroup>
            {actionsFor(row.original).map((action) => (
              <Button
                key={action}
                variant="outline"
                size="sm"
                onClick={() => setPending({ url: row.original, action })}
              >
                {ACTION_TEXT[action].button}
              </Button>
            ))}
          </ButtonGroup>
        ),
      },
    ],
    [],
  );

  const selectStatus = (s: Tab) => {
    setStatus(s);
    setPage(0);
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="type-title">Đường dẫn</h1>
        <p className="type-body-sm text-muted-foreground">
          Mọi địa chỉ website từng có và trạng thái hiện tại. Máy chủ web đọc sổ này; “Gỡ 410” chỉ ghi lại quyết định,
          vì địa chỉ không hoạt động và không chuyển hướng vốn đã trả 410.
        </p>
      </div>

      <div className="flex flex-col gap-3 mb-4">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo đường dẫn..."
          className="sm:max-w-sm"
        />
      </div>

      {error && (
        <p role="alert" className="type-body-sm text-destructive mb-4">
          {error.message}
        </p>
      )}

      <Tabs value={status} onValueChange={(v) => selectStatus(v as Tab)}>
        {/* Seven tabs do not fit a phone; scroll the strip instead of the page. */}
        <div className="overflow-x-auto">
          <TabsList>
            {(["all", ...STATUSES, "noindex"] as const).map((s) => (
              <TabsTrigger key={s} value={s}>
                {s === "all"
                  ? `Tất cả ${all}`
                  : s === "noindex"
                    ? `Noindex ${data?.noindex ?? 0}`
                    : `${URL_STATUS_LABEL[s]} ${counts[s] ?? 0}`}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value={status}>
          <DataTable
            columns={columns}
            data={data?.items ?? []}
            isLoading={isLoading}
            getRowId={(u) => u.path}
            hideSearch
          />
        </TabsContent>
      </Tabs>

      <div className="flex items-center justify-between mt-4">
        <span className="type-body-sm text-muted-foreground">{total} đường dẫn</span>
        <ButtonGroup>
          <Button variant="outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Trước
          </Button>
          <Button variant="outline" disabled={page + 1 >= pageCount} onClick={() => setPage((p) => p + 1)}>
            Sau
          </Button>
        </ButtonGroup>
      </div>

      <AdminDialog
        open={!!pending}
        onOpenChange={(open) => !open && setPending(null)}
        title={pending ? ACTION_TEXT[pending.action].title : ""}
        description={pending?.url.path ?? ""}
        size="lg"
      >
        {pending && (
          <ActionForm
            key={`${pending.action} ${pending.url.path}`}
            url={pending.url}
            action={pending.action}
            onClose={() => setPending(null)}
            onSaved={() => {
              queryClient.invalidateQueries({ queryKey: ["urls"] });
              queryClient.invalidateQueries({ queryKey: ["redirects"] });
            }}
          />
        )}
      </AdminDialog>
    </div>
  );
}

function ActionForm({
  url,
  action,
  onClose,
  onSaved,
}: {
  url: LedgerUrl;
  action: Action;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [toPath, setToPath] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const res =
        action === "redirect"
          ? await createRedirectAction({ fromPath: url.path, toPath, note })
          : await decideUrlAction({ path: url.path, decision: action, note });
      if (res.error) throw new Error(res.error);
    },
    onSuccess: () => {
      toast.success(ACTION_TEXT[action].done);
      onSaved();
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        save.mutate();
      }}
      className="flex flex-col gap-5 p-6"
    >
      {action === "redirect" && (
        <Field>
          <FieldLabel>Chuyển đến *</FieldLabel>
          <Input value={toPath} onChange={(e) => setToPath(e.target.value)} placeholder="/san-pham/..." required />
        </Field>
      )}
      <Field>
        <FieldLabel>{action === "redirect" ? "Ghi chú cho chuyển hướng" : "Ghi chú"}</FieldLabel>
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={action === "redirect" ? "Vì sao đổi địa chỉ" : "Để trống thì giữ ghi chú cũ"}
        />
      </Field>

      {error && (
        <p role="alert" className="type-body-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Đang lưu..." : ACTION_TEXT[action].confirm}
        </Button>
      </div>
    </form>
  );
}
