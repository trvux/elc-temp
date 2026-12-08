import StarterKit from "@tiptap/starter-kit";

import { HEADING_LEVELS, sharedMarkExtensions, sharedNodeExtensions } from "@/shared/lib/tiptap-render";

/**
 * Bộ extension cho trình soạn thảo admin: đúng bộ `sharedNode/MarkExtensions` mà trang công khai dùng để hiển thị
 * (nội dung viết ở đây hiện y hệt ngoài web), cộng StarterKit cho phần chỉ có khi soạn (hoàn tác, con trỏ kéo thả).
 * Tắt các mục StarterKit đã nằm trong bộ chung để không trùng tên (trùng gây lỗi chọn/focus khó đoán).
 * Không import file này từ trang công khai: nó kéo StarterKit (xem ghi chú đầu tiptap-render.ts).
 */
export const getEditorExtensions = () => [
  StarterKit.configure({
    horizontalRule: false,
    link: false,
    underline: false,
    heading: { levels: [...HEADING_LEVELS] },
  }),
  ...sharedNodeExtensions(),
  ...sharedMarkExtensions(),
];
