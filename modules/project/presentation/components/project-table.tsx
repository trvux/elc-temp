"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Image from "next/image";

import { type DataTablePage, DataTable } from "@/shared/components/rex/patterns/data-table";
import { Badge } from "@/shared/components/rex/ui/badge";
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/shared/components/rex/ui/item";

import { projectListHref, type ProjectListParams } from "../../application/projectList";
import type { ProjectWithCategory } from "../../domain/types";

function Thumb({ project }: { project: ProjectWithCategory }) {
  const url = project.images?.[0]?.url;
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      {url && (
        <Image src={url} alt="" width={40} height={40} sizes="40px" className="size-10 object-cover" />
      )}
    </span>
  );
}

function Status({ project }: { project: ProjectWithCategory }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Badge variant={project.isPublished ? "secondary" : "outline"} className="font-normal">
        {project.isPublished ? "Đang hiển thị" : "Đang ẩn"}
      </Badge>
      {project.isFeatured && (
        <Badge variant="secondary" className="font-normal">
          Nổi bật
        </Badge>
      )}
    </span>
  );
}

const columns: ColumnDef<ProjectWithCategory>[] = [
  {
    id: "du-an",
    header: "Dự án",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-3">
        <Thumb project={row.original} />
        <span className="truncate">{row.original.title}</span>
      </span>
    ),
  },
  {
    id: "loai-hinh",
    header: "Loại hình",
    meta: { width: 200 },
    cell: ({ row }) => (
      <span className="block truncate text-muted-foreground">
        {row.original.projectType?.name ?? "—"}
      </span>
    ),
  },
  {
    id: "trang-thai",
    header: "Hiển thị",
    meta: { width: 220 },
    cell: ({ row }) => <Status project={row.original} />,
  },
  {
    id: "thu-tu",
    header: () => <span className="block text-right">Thứ tự</span>,
    meta: { width: 96 },
    cell: ({ row }) => (
      <span className="block text-right font-mono text-xs text-muted-foreground tabular-nums">
        {row.original.orderIndex}
      </span>
    ),
  },
];

/** Danh sách dự án: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function ProjectTable({
  rows,
  params,
  pagination,
}: {
  rows: ProjectWithCategory[];
  params: ProjectListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Dự án"
      columns={columns}
      data={rows}
      getRowId={(p) => p.id}
      rowHref={(p) => `/admin/projects/${p.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => projectListHref(params, { page })}
      renderItem={(p) => (
        <>
          <ItemMedia>
            <Thumb project={p} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{p.title}</ItemTitle>
            <ItemDescription className="line-clamp-1">
              {p.projectType?.name ?? "Chưa chọn loại hình"}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <Badge variant={p.isPublished ? "secondary" : "outline"} className="font-normal">
              {p.isPublished ? "Hiển thị" : "Ẩn"}
            </Badge>
          </ItemActions>
        </>
      )}
    />
  );
}
