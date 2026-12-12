import Image from "next/image";

// Ô 02 của hero (elc-temp#115): cảnh 3D dựng Blender, học ô 04 của /rex (không phải cửa sổ HTML).
// Một bản vẽ tách thành các lớp (nền, ống gió, ống đồng, thiết bị, kích thước, tường) nổi chồng nhau, nghiêng phối cảnh, trên nền gradient Rex.
// Ý: "bóc tách" = đọc từng lớp của bản vẽ. Ảnh trong suốt đặt trên nền CSS; đổi ảnh: thay public/images/home/stage-*.webp.
// Dải sáng chạy và hạt mịn học /rex (dải ĐEN alpha ≤ 4,3%). Không số liệu tiền, không dock.
export function QuoteWindow() {
  return (
    <div className="hero-stage min-w-0 rounded-[14px]">
      <Image
        src="/images/home/stage-tall.webp"
        alt="Bản vẽ mặt bằng điều hòa tách thành các lớp: tường, kích thước, thiết bị, ống đồng, ống gió, nổi chồng nhau theo phối cảnh"
        width={1600}
        height={1920}
        sizes="(min-width: 1024px) 45vw, 100vw"
        priority
        className="stage-art stage-art--tall"
      />
      <Image src="/images/home/stage-wide.webp" alt="" aria-hidden width={1600} height={1000} sizes="100vw" className="stage-art stage-art--wide" />
      <p className="stage-status"><span aria-hidden className="stage-status__dot" />Bản vẽ tách thành 5 lớp</p>
      <span aria-hidden className="hero-stage__band" />
      <span aria-hidden className="hero-stage__grain" />
    </div>
  );
}
