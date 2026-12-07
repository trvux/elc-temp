// Nguồn duy nhất cho "một khối" của site. Trang KHÔNG được tự dựng khối bằng Card + className.
import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { Card } from "@/components/ui/card"
import { cn } from "cn"

const pane = cva("min-w-0 gap-0 rounded-lg p-6 md:p-8 lg:p-16", {
  variants: {
    tone: { default: "", inverse: "inverse" },
    height: { auto: "", screen: "md:min-h-svh" },
  },
  defaultVariants: { tone: "default", height: "auto" },
})

type Props = Omit<ComponentProps<typeof Card>, "as"> & VariantProps<typeof pane> & { as?: "section" | "article" | "aside" | "div" }

export function Pane({ as = "section", tone, height, className, ...props }: Props) {
  return <Card as={as} className={cn(pane({ tone, height }), className)} {...props} />
}
