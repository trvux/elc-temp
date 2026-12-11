"use client";

import { DownloadIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/components/rex/ui/button";

import { downloadInquiryExport } from "../export-download";

/**
 * Tải file Excel theo trạng thái và kỳ đang lọc (API xuất chưa lọc theo kênh hay từ khoá).
 * `from` là ngày theo lịch Việt Nam, tính ở trang server.
 */
export function InquiryExportButton({
  status,
  from,
  disabled,
}: {
  status: string | null;
  from: string | null;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    const res = await downloadInquiryExport({
      status: status ?? undefined,
      from: from ?? undefined,
    });
    setBusy(false);
    if (res.ok) toast.success(`Đã tải ${res.fileName}`);
    else toast.error(res.error);
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={run}
      disabled={busy || disabled}
      title="Xuất theo trạng thái và kỳ đang lọc"
      className="focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
    >
      <DownloadIcon aria-hidden />
      {busy ? "Đang xuất…" : "Xuất Excel"}
    </Button>
  );
}
