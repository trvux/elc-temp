"use client";

import { useQuery } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";

import { DataTable } from "@/shared/components/ui/data-table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";

import type { SearchTerm } from "../../domain";
import { getSearchTermsAction } from "../search-terms-actions";

const columns: ColumnDef<SearchTerm>[] = [
  { accessorKey: "term", header: "Từ khoá", cell: ({ row }) => <span className="break-all">{row.original.term}</span> },
  {
    accessorKey: "pagePath",
    header: "Tìm ở trang",
    cell: ({ row }) => <span className="type-mono break-all">{row.original.pagePath || "-"}</span>,
  },
  { accessorKey: "searches", header: "Số lần tìm" },
  { accessorKey: "zeroResults", header: "Lần ra 0" },
  { accessorKey: "lastResults", header: "Kết quả lần cuối" },
  {
    accessorKey: "lastAt",
    header: "Tìm lần cuối",
    cell: ({ row }) => (
      <span className="type-body-sm text-muted-foreground">
        {new Date(row.original.lastAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}
      </span>
    ),
  },
];

export function SearchTerms() {
  const [tab, setTab] = useState<"all" | "zero">("all");
  const { data, isLoading, error } = useQuery<SearchTerm[], Error>({
    queryKey: ["search-terms", tab],
    queryFn: async () => {
      const res = await getSearchTermsAction(tab === "zero");
      if (res.error) throw new Error(res.error);
      return res.data;
    },
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="type-title">Từ khoá tìm kiếm</h1>
        <p className="type-body-sm text-muted-foreground">
          Khách gõ gì vào ô tìm sản phẩm trong 90 ngày qua, nhiều nhất 200 dòng. Ô tìm chỉ tìm trong trang đang xem, nên ra 0 ở trang này không có nghĩa là shop không bán. Số điện thoại và email không được lưu.
        </p>
      </div>

      {error && (
        <p role="alert" className="type-body-sm text-destructive mb-4">
          {error.message}
        </p>
      )}

      <Tabs value={tab} onValueChange={(v) => setTab(v as "all" | "zero")}>
        <TabsList>
          <TabsTrigger value="all">Tất cả</TabsTrigger>
          <TabsTrigger value="zero">Có lần ra 0 kết quả</TabsTrigger>
        </TabsList>
        <TabsContent value={tab}>
          <DataTable columns={columns} data={data ?? []} isLoading={isLoading} getRowId={(t) => `${t.term} ${t.pagePath}`} hideSearch />
        </TabsContent>
      </Tabs>
    </div>
  );
}
