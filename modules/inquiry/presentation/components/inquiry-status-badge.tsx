import { Badge } from "@/shared/components/rex/ui/badge";
import { cn } from "@/shared/lib/utils";

import { INQUIRY_STATUSES, type InquiryStatus } from "../../domain";

const LABEL = Object.fromEntries(
  INQUIRY_STATUSES.map((s) => [s.value, s.label]),
) as Record<InquiryStatus, string>;

/** Trạng thái yêu cầu. "Mới" là việc cần làm nên cam (như badge ở Sidebar); còn lại trung tính. */
export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  return (
    <Badge
      variant={status === "new" ? "default" : "secondary"}
      className={cn(
        "font-normal",
        status === "new" && "bg-accent-orange/15 text-foreground",
        status === "closed" && "bg-transparent text-muted-foreground",
      )}
    >
      {LABEL[status]}
    </Badge>
  );
}
