"use client";

import { FileIcon, FileTextIcon, RulerIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/components/rex/ui/button";

import { fileKind, formatFileSize, type InquiryAttachment } from "../../domain";
import { getInquiryAttachmentLinkAction } from "../actions";

type Link =
  | { status: "loading" }
  | { status: "ready"; url: string }
  | { status: "expired" }
  | { status: "error" };

/**
 * Tệp khách gửi. Tệp riêng tư không có địa chỉ cố định: mở ra thì xin link 5 phút.
 * Mỗi tệp được kiểm khi mở chi tiết (còn hay đã hết 12 tháng); ảnh giữ link để hiện
 * hình nhỏ, PDF/bản vẽ xin link mới khi bấm nên link không bao giờ cũ.
 */
export function InquiryAttachments({
  inquiryId,
  attachments,
}: {
  inquiryId: string;
  attachments: InquiryAttachment[];
}) {
  const [links, setLinks] = useState<Record<number, Link>>({});

  useEffect(() => {
    let cancelled = false;
    attachments.forEach((a, index) => {
      if (!a.private) return;
      setLinks((c) => ({ ...c, [index]: { status: "loading" } }));
      void getInquiryAttachmentLinkAction(inquiryId, index).then((res) => {
        if (cancelled) return;
        setLinks((c) => ({
          ...c,
          [index]: res.data
            ? { status: "ready", url: res.data.url }
            : res.expired
              ? { status: "expired" }
              : { status: "error" },
        }));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [inquiryId, attachments]);

  async function open(index: number) {
    const res = await getInquiryAttachmentLinkAction(inquiryId, index);
    if (res.data) {
      window.open(res.data.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (res.expired) {
      setLinks((c) => ({ ...c, [index]: { status: "expired" } }));
      return;
    }
    toast.error(res.error ?? "Không mở được tệp.");
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {attachments.map((a, index) => {
        const kind = fileKind(a);
        const link = links[index];
        const expired = link?.status === "expired";
        const Icon = kind === "pdf" ? FileTextIcon : kind === "cad" ? RulerIcon : FileIcon;
        const thumb =
          kind === "image"
            ? !a.private && a.url
              ? a.url
              : link?.status === "ready"
                ? link.url
                : null
            : null;

        return (
          <li
            key={index}
            className="flex min-w-0 items-center gap-3 rounded-lg bg-muted p-2"
          >
            {thumb ? (
              // eslint-disable-next-line @next/next/no-img-element -- link ký ngắn hạn của tệp riêng tư, không qua next/image
              <img
                src={thumb}
                alt=""
                className="size-10 shrink-0 rounded-md object-cover"
              />
            ) : (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-card text-muted-foreground">
                <Icon aria-hidden className="size-4" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{a.name}</p>
              <p className="font-mono text-xs text-muted-foreground">
                {expired
                  ? "Đã hết hạn (lưu 12 tháng)"
                  : link?.status === "error"
                    ? "Lỗi tải"
                    : a.size
                      ? formatFileSize(a.size)
                      : ""}
              </p>
            </div>
            {!expired && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  !a.private && a.url
                    ? window.open(a.url, "_blank", "noopener,noreferrer")
                    : void open(index)
                }
              >
                {kind === "cad" ? "Tải" : "Mở"}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
