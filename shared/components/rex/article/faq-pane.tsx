import { ChevronDown } from "lucide-react";

import { Pane } from "@/shared/components/rex/patterns/pane";

/** Hỏi đáp: mỗi câu là một `<details>` (mở bằng bàn phím, không cần JS). Rỗng thì không vẽ gì. Cùng mảng với JSON-LD FAQPage của trang. */
export function FaqPane({ faqs }: { faqs: { id: string; question: string; answer: string }[] }) {
  if (faqs.length === 0) return null;
  return (
    <Pane title="Câu hỏi thường gặp">
      <div className="flex flex-col">
        {faqs.map((f) => (
          <details key={f.id} className="group border-b border-border last:border-b-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-3 py-3 text-base transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 break-words">{f.question}</span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-base group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="px-3 pb-4 text-sm whitespace-pre-line text-muted-foreground">{f.answer}</p>
          </details>
        ))}
      </div>
    </Pane>
  );
}
