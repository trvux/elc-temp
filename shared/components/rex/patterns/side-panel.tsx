"use client"

// Khung phụ bấm mới mở: Sheet bên phải trên máy tính, Drawer từ dưới trên điện thoại (luật chon-component).
import type { ReactNode } from "react"

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/shared/components/rex/ui/drawer"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/shared/components/rex/ui/sheet"
import { useIsMobile } from "@/shared/hooks/use-mobile"

export function SidePanel({ open, onOpenChange, title, description, children }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
}) {
  const mobile = useIsMobile()
  const body = <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-6 py-6">{children}</div>
  if (mobile)
    return (
      <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
        <DrawerContent>
          <DrawerHeader className="gap-1 border-b px-6 pt-2 pb-4 group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle className="text-xl font-normal tracking-tight">{title}</DrawerTitle>
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </DrawerHeader>
          {body}
        </DrawerContent>
      </Drawer>
    )
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 data-[side=right]:sm:max-w-md">
        <SheetHeader className="gap-1 border-b p-6 pb-4">
          <SheetTitle className="pr-8 text-xl font-normal tracking-tight">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        {body}
      </SheetContent>
    </Sheet>
  )
}
