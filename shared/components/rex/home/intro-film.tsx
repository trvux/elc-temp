import Image from "next/image";

// Ô 04 (elc-temp#115): đoạn giới thiệu hai tông + "film" cảnh 3D dựng sẵn, học /rex (intro-card: chữ trên, cảnh nghiêng phối cảnh, mờ theo chiều sâu bên dưới).
// Cảnh là bản vẽ CAD ví dụ (nhãn "ví dụ" nằm trong bản vẽ) dựng bằng Blender; bản sáng/tối và rộng/dọc như Rex. Đổi ảnh: thay file trong public/images/home/film-*.webp.
const VARIANTS = [
  { theme: "light", shape: "wide", w: 3560, h: 1420 },
  { theme: "light", shape: "tall", w: 1400, h: 1800 },
  { theme: "dark", shape: "wide", w: 3560, h: 1420 },
  { theme: "dark", shape: "tall", w: 1400, h: 1800 },
] as const;

export function IntroFilm({ lead, rest, note }: { lead: string; rest: string; note: string }) {
  return (
    <section aria-labelledby="intro-film-text" className="intro-film min-w-0 rounded-[14px] lg:min-h-[calc(100svh+40px)]">
      <div className="intro-film__copy">
        <p id="intro-film-text" className="text-2xl tracking-tight text-pretty lg:text-3xl">
          {lead} <span className="text-muted-foreground">{rest}</span>
        </p>
        <p className="mt-6 text-xl text-muted-foreground lg:text-2xl">{note}</p>
      </div>
      <div className="intro-film__stage">
        {VARIANTS.map((v) => (
          <Image
            key={`${v.theme}-${v.shape}`}
            src={`/images/home/film-${v.shape}-${v.theme}.webp`}
            alt={v.theme === "light" && v.shape === "wide" ? "Bản vẽ CAD mặt bằng điều hòa và thông gió nhà phố 3 tầng, hiển thị nghiêng theo phối cảnh (ví dụ minh hoạ)" : ""}
            aria-hidden={!(v.theme === "light" && v.shape === "wide") || undefined}
            width={v.w}
            height={v.h}
            sizes="(min-width: 1024px) 100vw, 100vw"
            loading="lazy"
            className={`intro-film__img intro-film__img--${v.theme} intro-film__img--${v.shape}`}
          />
        ))}
      </div>
    </section>
  );
}
