import type { Metadata } from "next"
import { ToastTriggers } from "@/components/patterns/demo-triggers"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Label, TwoTone } from "@/components/patterns/typography"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export const metadata: Metadata = { title: "Mẫu lớp nổi", robots: { index: false, follow: false } }

export default function MauLopNoi() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Mẫu", "/mau"], ["Dữ liệu", "/mau/du-lieu"], ["Trạng thái", "/mau/trang-thai"], ["Lớp nổi", "/mau/lop-noi"]]} current="Lớp nổi" />
      <PageMain>
        <Pane aria-labelledby="t-ln">
          <Label>Thư viện sống</Label>
          <TwoTone as="h1" id="t-ln" size="d" className="mt-4" lead="Mẫu lớp nổi." rest="Hộp thoại, menu, và thứ tự chồng lớp." />
        </Pane>
        <Pane aria-labelledby="t-hd">
          <TwoTone id="t-hd" lead="Hộp thoại" rest="có menu mở từ bên trong." size="h" />
          <div className="mt-8 flex flex-wrap gap-4">
            <Dialog>
              <DialogTrigger render={<Button />}>Mở hộp thoại</DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Gửi bản vẽ</DialogTitle>
                  <DialogDescription>Menu bên dưới phải nằm TRÊN hộp thoại (tầng popover).</DialogDescription>
                </DialogHeader>
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="secondary" />}>Chọn hạng mục</DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>Điều hòa trung tâm</DropdownMenuItem>
                    <DropdownMenuItem>Cấp khí tươi</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </DialogContent>
            </Dialog>
          </div>
        </Pane>

        <Pane aria-labelledby="t-xn">
          <TwoTone id="t-xn" lead="Xác nhận" rest="hành động không hoàn tác được." size="h" />
          <div className="mt-8">
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="destructive" />}>Xoá dự án</AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Xoá dự án này?</AlertDialogTitle>
                  <AlertDialogDescription>Dự án sẽ biến khỏi trang công khai. Bạn khôi phục được trong 30 ngày.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Giữ lại</AlertDialogCancel>
                  <AlertDialogAction variant="destructive">Xoá dự án</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </Pane>

        <Pane aria-labelledby="t-ts">
          <TwoTone id="t-ts" lead="Thông báo nổi" rest="kết quả của hành động đã xong." size="h" />
          <div className="mt-8"><ToastTriggers /></div>
        </Pane>
      </PageMain>
      <SiteFooter>Trang mẫu, không lập chỉ mục.</SiteFooter>
    </>
  )
}
