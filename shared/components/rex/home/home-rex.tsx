// KHUNG trang chủ giao diện mới (elc-temp#115): chỉ dựng bố cục lớn của /rex, các pane còn RỖNG.
// Số đo lấy từ /rex ở 1432x830 (docs: ~/Desktop/rex-superlogical-ux/04-co-che/hinh-anh-rex-lam-nhu-the-nao.md):
//   lề 6px, khe 6px, bo 14px; hero 3 cột 1 : 1.95 : 1 cao 100vh - 12px; intro một pane cao 100vh + 40px; hai hàng đôi cao 100vh - 12px;
//   một pane đầy 100vh - 12px; hàng đôi có một bên là chữ không nền; pane "capsules" 100vh - 60px; pane tính năng 554px; dải mời cuối trang.
// Dưới 1024px tất cả MỘT cột, pane cao theo nội dung (Rex ở 390 và 820). IA và chất liệu từng pane điền sau, theo từng brief.
import { Network, Snowflake, Wind, Wrench } from "lucide-react";

import { IntroFilm } from "@/shared/components/rex/home/intro-film";
import { ContactPane } from "@/shared/components/rex/home/contact-pane";
import { SystemStory } from "@/shared/components/rex/home/system-story";
import { WordReel } from "@/shared/components/rex/home/word-reel";
import { QuoteWindow } from "@/shared/components/rex/home/quote-window";
import { HeroPitch } from "@/shared/components/rex/patterns/hero-pitch";
import { HOME_ENTRIES } from "@/shared/lib/home-content";
import { cn } from "@/shared/lib/utils";

const SYSTEM_ICONS = [Network, Snowflake, Wind, Wrench];
const SYSTEMS = HOME_ENTRIES.slice(0, 4).map((e, i) => ({ label: e.title, href: e.links[0].href, icon: SYSTEM_ICONS[i] }));

const FULL = "lg:min-h-[calc(100svh-12px)]";
const HERO_FULL = "min-[100rem]:min-h-[calc(100svh-12px)]";

/** Một ô của khung. `bare`: không nền (chữ nằm trực tiếp trên giấy, như ô "manifesto" của Rex). */
function Slot({ id, role, size, bare, className }: { id: string; role: string; size: string; bare?: boolean; className?: string }) {
  return (
    <section
      aria-label={`${id} ${role}`}
      className={cn(
        "relative flex min-h-96 min-w-0 flex-col justify-between rounded-[14px] p-5 font-mono text-xs uppercase text-muted-foreground",
        bare ? "border border-dashed border-border" : "bg-pane",
        className,
      )}
    >
      <span>{id} · {role}</span>
      <span className="normal-case">{size}</span>
    </section>
  );
}

export function HomeRex() {
  return (
    <main data-surface="marketing" className="flex flex-col gap-[6px] p-[6px]">
      {/* 1 · Hero: chữ | hình lớn | hình phụ (Rex: masthead showcase, 1 : 1.95 : 1, cao 100vh - 12px) */}
      <div data-hero-section className={cn("hero-grid grid gap-[6px]", HERO_FULL)}>
        <HeroPitch
          title="Điện máy ELC."
          lead="Nhà thầu điều hòa và thông gió, từ bản vẽ đến bàn giao."
          primary={{ label: "Gửi bản vẽ", href: "/form" }}
          secondary={{ label: "Dự án", href: "/du-an" }}
          systems={SYSTEMS}
        />
        <QuoteWindow />
        <div className="hero-side grid min-w-0 gap-[6px]">
        <WordReel
          lead="Chúng tôi nhận trọn gói điều hòa và thông gió cho"
          words={["biệt thự.", "nhà ở cao cấp.", "văn phòng.", "showroom.", "trụ sở.", "nhà hàng.", "quán.", "cơ sở kinh doanh.", "nhà phố.", "căn hộ.", "chung cư.", "trường học.", "phòng khám.", "cơ sở y tế.", "mọi hạng mục HVAC."]}
          summary="Chúng tôi nhận trọn gói điều hòa và thông gió cho biệt thự, nhà ở cao cấp, văn phòng, showroom, trụ sở, nhà hàng, quán, cơ sở kinh doanh, nhà phố, căn hộ, chung cư, trường học, phòng khám, cơ sở y tế, mọi hạng mục HVAC."
        />
        <ContactPane />
        </div>
      </div>

      {/* 2 · intro-card: một pane đầy, cao hơn một màn (872px ở 830) */}
      <IntroFilm
        lead="Điện máy ELC là nhà thầu EPC điều hòa và thông gió: khảo sát, thiết kế, cung ứng và thi công cho biệt thự, văn phòng, nhà hàng và cơ sở kinh doanh."
        rest="Mỗi công trình đi từ bản vẽ, bóc tách khối lượng, báo giá tách thiết bị, vật tư, nhân công, tới thi công và bàn giao."
      />

      {/* 3 · story-row: hai pane bằng nhau */}
      <div className="grid gap-[6px] lg:grid-cols-2">
        <Slot id="06" role="hàng đôi · trái" size="50% · 100vh − 12px" className={FULL} />
        <SystemStory />
      </div>

      {/* 4 · scripting-card: một pane đầy */}
      <Slot id="08" role="một pane đầy" size="100% · 100vh − 12px" className={FULL} />

      {/* 5 · pair-row: một pane + một ô chữ không nền */}
      <div className="grid gap-[6px] lg:grid-cols-2">
        <Slot id="09" role="hàng đôi · pane" size="50% · 100vh − 12px" className={FULL} />
        <Slot id="10" role="hàng đôi · chữ không nền" size="50% · không nền" bare className={FULL} />
      </div>

      {/* 6 · pair-row: hai pane */}
      <div className="grid gap-[6px] lg:grid-cols-2">
        <Slot id="11" role="hàng đôi · trái" size="50% · 100vh − 12px" className={FULL} />
        <Slot id="12" role="hàng đôi · phải" size="50% · 100vh − 12px" className={FULL} />
      </div>

      {/* 7 · capsules-card: một pane đầy, thấp hơn một màn (770px ở 830) */}
      <Slot id="13" role="vật thể · một pane đầy" size="100% · 100vh − 60px" className="lg:min-h-[calc(100svh-60px)]" />

      {/* 8 · features-card: pane tính năng 554px */}
      <Slot id="14" role="tính năng · lưới" size="100% · 554px" className="lg:min-h-[34.6rem]" />

      {/* 9 · signup: dải mời, không nền (248px); chân trang nằm ngoài, ở layout */}
      <Slot id="15" role="dải mời · không nền" size="100% · 248px" bare className="min-h-48 lg:min-h-62" />
    </main>
  );
}
