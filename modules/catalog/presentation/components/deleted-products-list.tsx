"use client";

import { PackageIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/components/rex/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/shared/components/rex/ui/item";

import { thumbOf } from "../../application/productList";
import { PRODUCT_STATUS_MAP } from "../../domain/constants";
import type { ProductWithRelations } from "../../domain/types";
import { restoreProductAction } from "../actions";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

const day = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});

const mpnOf = (p: ProductWithRelations) =>
  (p.variants?.find((v) => v.id === p.defaultVariantId) ?? p.variants?.[0])
    ?.mpn ?? "";

/** Danh sách sản phẩm đã xoá, mỗi dòng có "Khôi phục". Khôi phục xong dòng biến mất và có link mở lại sản phẩm. */
export function DeletedProductsList({
  rows,
}: {
  rows: ProductWithRelations[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const restore = (p: ProductWithRelations) => {
    setBusyId(p.id);
    startTransition(async () => {
      const res = await restoreProductAction(p.id);
      setBusyId(null);
      if (res.error)
        return void toast.error(`Chưa khôi phục được: ${res.error}`);
      toast.success(`Đã khôi phục “${p.name}”`, {
        action: {
          label: "Mở",
          onClick: () => router.push(`/admin/products/${p.id}`),
        },
      });
      router.refresh();
    });
  };

  return (
    <ItemGroup className="gap-2">
      {rows.map((p) => {
        const src = thumbOf(p);
        const mpn = mpnOf(p);
        return (
          <Item
            key={p.id}
            variant="muted"
            className="min-w-0 flex-wrap @sm:flex-nowrap"
          >
            <ItemMedia variant="image" className="bg-background">
              {src ? (
                <Image src={src} alt="" width={40} height={40} sizes="40px" />
              ) : (
                <PackageIcon aria-hidden className="text-muted-foreground" />
              )}
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0.5">
              <ItemTitle className="line-clamp-2 w-full font-normal">
                {p.name}
              </ItemTitle>
              <ItemDescription className="flex flex-wrap items-center gap-x-2 text-xs">
                {mpn && <span className="font-mono">{mpn}</span>}
                {p.deletedAt && (
                  <span>Xoá ngày {day.format(new Date(p.deletedAt))}</span>
                )}
                <span>Khôi phục về: {PRODUCT_STATUS_MAP[p.status]}</span>
              </ItemDescription>
            </ItemContent>
            <ItemActions className="basis-full justify-end @sm:ml-auto @sm:basis-auto">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className={FOCUS}
                disabled={busyId !== null}
                onClick={() => restore(p)}
              >
                {busyId === p.id ? "Đang khôi phục…" : "Khôi phục"}
              </Button>
            </ItemActions>
          </Item>
        );
      })}
    </ItemGroup>
  );
}
