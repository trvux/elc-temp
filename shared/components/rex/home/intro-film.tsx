import Image from "next/image";

// Ô 04 (elc-temp#115): đoạn giới thiệu hai tông + "film" cảnh 3D dựng sẵn, học /rex (intro-card: chữ trên, cảnh nghiêng phối cảnh, mờ theo chiều sâu bên dưới).
// Cảnh là bản vẽ CAD ví dụ (nhãn "ví dụ" nằm trong bản vẽ) dựng bằng Blender; luôn tối ở cả hai chế độ sáng/tối (như Rex: ô 04 của /rex ở giao diện sáng vẫn đen) và rộng (từ 1024px) / vừa 808:492 (tablet 768-1023px) / vuông (điện thoại, máy tính bảng) như Rex. Đổi ảnh: thay file trong public/images/home/film-*.webp.
const VARIANTS = [
  { shape: "wide", w: 3560, h: 1420 },
  { shape: "mid", w: 1640, h: 1000 },
  { shape: "sq", w: 1500, h: 1500 },
] as const;

export function IntroFilm({ lead, rest }: { lead: string; rest: string }) {
  return (
    <section aria-labelledby="intro-film-text" className="intro-film min-w-0 rounded-[14px]">
      <div className="intro-film__copy">
        <p id="intro-film-text" className="intro-film__text tracking-tight text-pretty">
          {lead} <span className="text-muted-foreground">{rest}</span>
        </p>
      </div>
      <div className="intro-film__stage">
        {VARIANTS.map((v) => (
          <Image
            key={v.shape}
            src={`/images/home/film-${v.shape}-dark.webp`}
            alt={v.shape === "wide" ? "Bản vẽ CAD mặt bằng điều hòa và thông gió nhà phố 3 tầng, hiển thị nghiêng theo phối cảnh" : ""}
            aria-hidden={v.shape !== "wide" || undefined}
            width={v.w}
            height={v.h}
            sizes="(min-width: 1024px) 100vw, 100vw"
            loading="lazy"
            className={`intro-film__img intro-film__img--${v.shape}`}
          />
        ))}
      </div>
    </section>
  );
}
