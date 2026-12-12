"use client"

// Ảnh sản phẩm: carousel (kéo chuột, vuốt ngón, vuốt trackpad, mũi tên, phím trái/phải) và hàng ảnh nhỏ. Không tự chuyển: khách đang soi chi tiết máy.
// Mọi ảnh đều nằm trong HTML.
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"

import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/shared/components/rex/ui/carousel"
import { cn } from "@/shared/lib/utils"

export function ProductGallery({ images, alt }: { images: { url: string; alt?: string | null }[]; alt: string }) {
  const [api, setApi] = useState<CarouselApi>()
  const [index, setIndex] = useState(0)
  const [plugins] = useState(() => [WheelGesturesPlugin()])

  // Ảnh đang xem luôn thấy được trong hàng ảnh nhỏ (điện thoại cuộn ngang). "nearest" nên trang không nhảy.
  const thumbs = useRef<HTMLUListElement>(null)
  useEffect(() => {
    thumbs.current?.children[index]?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
  }, [index])

  useEffect(() => {
    if (!api) return
    const onSelect = () => setIndex(api.selectedScrollSnap())
    api.on("select", onSelect)
    return () => {
      api.off("select", onSelect)
    }
  }, [api])

  const frame = "relative aspect-video w-full overflow-hidden rounded-lg bg-white lg:aspect-4/3"
  if (images.length === 0) return <p className={cn(frame, "grid place-items-center text-sm text-muted-foreground")}>Chưa có ảnh</p>

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Carousel setApi={setApi} opts={{ loop: true, breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } } }} plugins={plugins} aria-label="Ảnh sản phẩm" className="cursor-grab select-none active:cursor-grabbing">
        <CarouselContent>
          {images.map((image, i) => (
            <CarouselItem key={image.url} aria-label={`Ảnh ${i + 1} trên ${images.length}`}>
              <div className={frame}>
                <Image src={image.url} alt={image.alt || alt} fill priority={i === 0} sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain" />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        {images.length > 1 && (
          <>
            <CarouselPrevious className="left-2" />
            <CarouselNext className="right-2" />
          </>
        )}
      </Carousel>
      {images.length > 1 && (
        <ul ref={thumbs} aria-label="Chọn ảnh" className="mx-auto flex w-fit max-w-full gap-2 overflow-x-auto rounded-lg bg-background p-2">
          {images.map((image, i) => (
            <li key={image.url} className="shrink-0">
              <button type="button" aria-label={`Xem ảnh ${i + 1}`} aria-pressed={i === index} onClick={() => api?.scrollTo(i)}
                className={cn("relative block h-12 w-16 overflow-hidden rounded-md bg-white opacity-50 transition-opacity duration-fast hover:opacity-100", i === index && "opacity-100 shadow-sm")}>
                <Image src={image.url} alt="" fill sizes="64px" className="object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
