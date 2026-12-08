import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/ui/empty";

/** Chỗ giữ cho trang chưa dựng lại (issue #168). Xoá dần khi từng trang có bản mới. */
export function Rebuilding({ name }: { name: string }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{name}</EmptyTitle>
        <EmptyDescription>Trang đang được dựng lại.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
