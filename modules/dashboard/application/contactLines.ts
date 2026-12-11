import { CHANNEL_LABEL } from "@/modules/inquiry/domain/constants";
import type { ContactChannel } from "@/modules/inquiry/domain/types";

/** Yêu cầu từ nút Zalo, Messenger, Hotline thường không có tên và số. */
export function contactLines(i: {
  name?: string | null;
  phone?: string | null;
  channel: ContactChannel;
}): { title: string; detail: string } {
  return {
    title: i.name || "Chưa có tên",
    detail: i.phone || `Qua ${CHANNEL_LABEL[i.channel]}`,
  };
}
