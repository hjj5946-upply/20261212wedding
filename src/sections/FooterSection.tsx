import { Section } from "../components/Section";
import type { WeddingConfig } from "../config/wedding";
import { IS_XMAS } from "../utils/season";
import { SnowflakeMark } from "../components/ChristmasOrnaments";
import { XmasDeco } from "../components/XmasDeco";

type Props = { data: WeddingConfig };

export function FooterSection({ data }: Props) {
  // 문구는 선택이다. 비워 두면(현재 설정) 장식만 나온다.
  const greeting = IS_XMAS ? data.christmas?.footerGreeting ?? "" : "";

  return (
    <Section id="footer" className="px-5 py-16 border-t border-neutral-100">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto h-[0.5px] w-24 bg-[#63a356]" />

        {/* 12월 시즌: 크레딧 바로 위 별 모빌. 매달린 모빌이라 천천히 흔들린다. */}
        {IS_XMAS && (
          <XmasDeco
            src="star_mobile.webp"
            className="mt-8 flex justify-center"
            imgClassName="h-16 w-auto"
            motion="swing"
            swing={7}
            duration="3.6s"
          />
        )}

        {greeting && (
          <div className="mt-3 flex items-center justify-center gap-2 text-[13px] tracking-[0.12em] text-neutral-500">
            <SnowflakeMark size={10} />
            <span>{greeting}</span>
            <SnowflakeMark size={10} />
          </div>
        )}

        <div className="mt-10 text-xs text-neutral-400">
          © Designed & Developed by Hong JeongJun
        </div>
      </div>
    </Section>
  );
}
