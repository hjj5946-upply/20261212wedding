import { IS_XMAS } from "../utils/season";
import { SnowflakeMark } from "./ChristmasOrnaments";

type Props = {
  english: string;
  korean: string;
};

export function SectionTitle({ english, korean }: Props) {
  return (
    <div className="text-center">
      <div className="text-[13px] font-semibold tracking-[0.22em] text-neutral-800">
        {english}
      </div>
      <div className="mt-2 text-sm font-semibold text-neutral-600">{korean}</div>
      {/* 12월 시즌에는 가는 선 대신 "선 — 눈결정 — 선" 으로 바꾼다.
          이 컴포넌트는 ABOUT US / GALLERY / ACCOUNT / LOCATION / OUR STORY 가
          공유하므로, 여기 한 줄이 전 섹션에 반영된다. */}
      {IS_XMAS ? (
        <div className="mx-auto mt-4 flex w-24 items-center justify-center gap-2">
          <span className="h-px flex-1 bg-[#c2d6ba]" />
          <SnowflakeMark size={12} />
          <span className="h-px flex-1 bg-[#c2d6ba]" />
        </div>
      ) : (
        <div className="mx-auto mt-4 h-px w-12 bg-[#c2d6ba]" />
      )}
    </div>
  );
}
