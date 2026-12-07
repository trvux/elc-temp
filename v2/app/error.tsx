"use client"
import { StatusPage } from "@/components/patterns/status-page"
import { Button } from "@/components/ui/button"

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <StatusPage kind="500" action={<Button onClick={reset}>Thử lại</Button>} />
}
