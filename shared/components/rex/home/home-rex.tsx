// KHUNG trang chủ giao diện mới (elc-temp#115): chỉ dựng bố cục lớn của /rex, các pane còn RỖNG.
// Số đo lấy từ /rex ở 1432x830 (docs: ~/Desktop/rex-superlogical-ux/04-co-che/hinh-anh-rex-lam-nhu-the-nao.md):
//   lề 6px, khe 6px, bo 14px; hero 3 cột 1 : 1.95 : 1 cao 100vh - 12px; intro một pane cao 100vh + 40px; hai hàng đôi cao 100vh - 12px;
//   một pane đầy 100vh - 12px; hàng đôi có một bên là chữ không nền; pane "capsules" 100vh - 60px; pane tính năng 554px; dải mời cuối trang.
// Dưới 1024px tất cả MỘT cột, pane cao theo nội dung (Rex ở 390 và 820). IA và chất liệu từng pane điền sau, theo từng brief.
import { Network, Snowflake, Wind, Wrench } from "lucide-react";

import { FeaturesGrid } from "@/shared/components/rex/home/features-grid";
import { IntroFilm } from "@/shared/components/rex/home/intro-film";
import { ContactPane } from "@/shared/components/rex/home/contact-pane";
import { TileStrip } from "@/shared/components/rex/home/tile-strip";
import { SystemStory } from "@/shared/components/rex/home/system-story";
import { WordReel } from "@/shared/components/rex/home/word-reel";
import { QuoteWindow } from "@/shared/components/rex/home/quote-window";
import { HeroPitch } from "@/shared/components/rex/patterns/hero-pitch";
import { HOME_ENTRIES } from "@/shared/lib/home-content";

const SYSTEM_ICONS = [Network, Snowflake, Wind, Wrench];
const SYSTEMS = HOME_ENTRIES.slice(0, 4).map((e, i) => ({ label: e.title, href: e.links[0].href, icon: SYSTEM_ICONS[i] }));

export function HomeRex() {
  return (
    <main data-surface="marketing" className="flex flex-col gap-[6px] p-[6px]">
      {/* 1 · Hero: chữ | hình lớn | hình phụ (Rex: masthead showcase, 1 : 1.95 : 1, cao 100vh - 12px) */}
      <div data-hero-section className="hero-grid grid gap-[6px]">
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
          lead="ELC làm trọn điều hòa và thông gió cho"
          words={["biệt thự.", "nhà ở cao cấp.", "văn phòng.", "showroom.", "trụ sở.", "nhà hàng.", "quán.", "cơ sở kinh doanh.", "nhà phố.", "căn hộ.", "chung cư.", "trường học.", "phòng khám.", "cơ sở y tế.", "mọi hạng mục HVAC."]}
          summary="ELC làm trọn điều hòa và thông gió cho biệt thự, nhà ở cao cấp, văn phòng, showroom, trụ sở, nhà hàng, quán, cơ sở kinh doanh, nhà phố, căn hộ, chung cư, trường học, phòng khám, cơ sở y tế, mọi hạng mục HVAC."
        />
        <ContactPane />
        </div>
      </div>

      {/* 2 · intro-card: một pane đầy, cao hơn một màn (872px ở 830) */}
      <IntroFilm
        lead="Không khí dễ chịu bắt đầu từ bản vẽ."
        rest="ELC thiết kế và thi công điều hòa, thông gió cho biệt thự, văn phòng và nhà hàng, để mỗi không gian mát vừa đủ và luôn thoáng. Gửi bản vẽ, bạn nhận báo giá rõ từng khoản trước khi quyết định."
      />

      {/* 3 · story-row: hai pane bằng nhau */}
      <div className="grid gap-[6px] pane2:grid-cols-2">
        <div data-slot="pane-empty" aria-hidden="true" className="pane-empty min-w-0 rounded-[14px] bg-pane" />
        <SystemStory />
      </div>

      {/* 4 · hàng ba pane bằng nhau: hai dải ảnh cong ở trên, chữ ở dưới (Rex ô 6 đến 8) */}
      <TileStrip />

      {/* 5 · lưới tính năng: tám điều ELC làm, icon nét mảnh, căn giữa (Rex ô features-card) */}
      <FeaturesGrid />
    </main>
  );
}
