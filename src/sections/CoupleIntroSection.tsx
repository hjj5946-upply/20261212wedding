// src/sections/CoupleIntroSection.tsx
import { memo, useEffect, useRef } from "react";
import { gsap } from "gsap";
import type { WeddingConfig, CoupleInfo } from "../config/wedding";
import { Section } from "../components/Section";
import { SectionTitle } from "../components/SectionTitle";
import { asset } from "../utils/asset";
import { useInView } from "../utils/useInView";
import { PhotoGuard } from "../components/PhotoGuard";
import { IS_XMAS } from "../utils/season";
import { XmasDeco } from "../components/XmasDeco";

type Props = { data: WeddingConfig };

// ─────────────────────────────────────────────
// InfoRow
// ─────────────────────────────────────────────
function InfoRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2 text-xs">
      <span className="min-w-[56px] shrink-0 font-semibold text-[#63a356]">
        {label}
      </span>
      <span className="text-neutral-700 whitespace-pre-line break-words">
        {value}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────
// PhotoCard
// ─────────────────────────────────────────────
const FALLBACK_PHOTO = asset("images/main_img.webp");

function PhotoCard({
  info,
  xmasLights = false,
}: {
  info: CoupleInfo;
  /** 12월 시즌에 사진 위쪽 가운데에 전구 줄을 건다. */
  xmasLights?: boolean;
}) {
  const tempImg = FALLBACK_PHOTO;

  return (
    <div className="h-full overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="px-4 pt-4">
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-neutral-100">
          {info.photoUrl ? (
            <img
              src={asset(info.photoUrl)}
              alt={`${info.name}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <img
              src={tempImg}
              alt={`${info.name}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          )}
          <PhotoGuard />

          {/* 전구 줄. PhotoGuard 위에 올리되 클릭은 통과시킨다.
              원본이 약 43° 기울어진 대각선 그림이라 -43° 돌려서 **수평으로 눕힌다.**
              회전해도 요소 박스(96×96)는 그대로라, 눕힌 줄은 박스 **세로 가운데**를
              지난다. 그래서 박스를 사진 위로 28px 올려 줄이 상단에 걸리게 했다.
              사진 박스가 overflow-hidden 이라 삐져나온 부분은 잘린다. */}
          {IS_XMAS && xmasLights ? (
            <img
              src={asset("images/light_line.webp")}
              alt=""
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-[-28px] z-10 h-[108px] w-auto -translate-x-1/2 rotate-[-43deg]"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          ) : null}
        </div>
      </div>

      <div className="px-4 py-4">
        <div className="text-center">
          <div className="text-base font-semibold text-neutral-900">
            {info.name}
          </div>
          {info.role ? (
            <div className="mt-1 text-[11px] text-neutral-500">{info.role}</div>
          ) : null}
          <div className="mx-auto mt-3 h-px w-10 bg-[#c2d6ba]" />
        </div>
        {info.introduction ? (
          <p className="mt-3 text-center text-xs leading-6 text-neutral-700 whitespace-pre-line break-words">
            {info.introduction}
          </p>
        ) : null}
        <div className="mt-4 space-y-2">
          <InfoRow label="MBTI" value={info.mbti} />
          <InfoRow label="취미" value={info.hobby} />
          <InfoRow label="좋아하는 것" value={info.favorite} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// CoupleIntroSection
// ─────────────────────────────────────────────
// 카드 내부 애니메이션 대상 (선택자는 기존과 동일)
function cardParts(card: HTMLElement) {
  return {
    photo: card.querySelector(".aspect-\\[3\\/4\\]"),
    name: card.querySelector(".text-base"),
    divider: card.querySelector(".bg-\\[\\#c2d6ba\\]"),
    intro: card.querySelector("p"),
    rows: card.querySelectorAll(".flex.items-start"),
  };
}

function CoupleIntroSectionBase({ data }: Props) {
  // ✅ 훅은 조건 없이 항상 호출한다(early return을 아래로 내림)
  const { ref: inViewRef, inView } = useInView<HTMLDivElement>(0.2);
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const groomRef   = useRef<HTMLDivElement | null>(null);
  const brideRef   = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // ── 섹션 벗어나면 리셋 ──────────────────
    if (!inView) {
      for (const card of [groomRef.current, brideRef.current]) {
        if (!card) continue;
        gsap.set(card, { clearProps: "all" });

        const { photo, name, divider, intro, rows } = cardParts(card);
        gsap.set([photo, name, divider, intro, ...Array.from(rows)], { clearProps: "all" });
      }
      return;
    }

    // ── 섹션 진입하면 애니메이션 재생 ────────
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      // 화면 밖에서 날아오는 거리 / 벽에 부딪혀 튕겨나가는 정도
      const FLY = 150;
      const REBOUND = 14;
      const FLIGHT = 0.4;   // 날아와 벽에 부딪히기까지
      const SETTLE = 0.5;   // 팅긴 뒤 제자리에 딱
      const CARD_IN = FLIGHT + SETTLE;

      // 카드 한 장: 옆에서 가속하며 날아와 → 벽에 부딪혀 살짝 튕기고 → 제자리
      const flyIn = (card: HTMLElement | null, dir: -1 | 1, at: number) => {
        if (!card) return;

        tl.fromTo(
          card,
          { x: FLY * dir, opacity: 0 },
          { x: -REBOUND * dir, opacity: 1, duration: FLIGHT, ease: "power3.in" },
          at
        );

        tl.to(
          card,
          { x: 0, duration: SETTLE, ease: "elastic.out(1, 0.5)" },
          at + FLIGHT
        );
      };

      // 카드 내부 요소들: 날아오는 동안 함께 채워져 착지 시점엔 완성된 상태
      const fillIn = (card: HTMLElement | null, at: number) => {
        if (!card) return;

        const { photo, name, divider, intro, rows } = cardParts(card);

        tl.from(photo, {
          opacity: 0,
          scale: 0.95,
          duration: 0.6,
          ease: "power2.out",
        }, at + 0.1);

        tl.from([name, divider], {
          opacity: 0,
          y: 10,
          duration: 0.5,
          ease: "power2.out",
          stagger: 0.08,
        }, at + 0.28);

        if (intro) {
          tl.from(intro, {
            opacity: 0,
            y: 8,
            duration: 0.5,
            ease: "power2.out",
          }, at + 0.42);
        }

        if (rows.length > 0) {
          tl.from(rows, {
            opacity: 0,
            y: 8,
            duration: 0.45,
            ease: "power2.out",
            stagger: 0.08,
          }, at + 0.52);
        }
      };

      // 신랑(왼쪽에서) → 착지 후 신부(오른쪽에서)
      const groomAt = 0;
      const brideAt = groomAt + CARD_IN;

      flyIn(groomRef.current, -1, groomAt);
      fillIn(groomRef.current, groomAt);

      flyIn(brideRef.current, 1, brideAt);
      fillIn(brideRef.current, brideAt);
    }, sectionRef);

    return () => ctx.revert();
  }, [inView]);

  if (!data.groomInfo && !data.brideInfo) return null;

  return (
    <Section
      id="couple"
      className="px-5 py-12 border-t border-neutral-100 bg-neutral-100"
    >
      <div ref={inViewRef} className="mx-auto max-w-3xl">
        {/* sectionRef는 GSAP context 범위용 */}
        <div ref={sectionRef}>
          {/* 12월 시즌: 제목 왼쪽 종.
              종처럼 좌우로 흔들리면서 제목 뒤를 천천히 왕복한다.
              제목 쪽이 z-10 이라 종은 글자 **뒤로** 지나간다. */}
          <div className="relative">
            {IS_XMAS && (
              <XmasDeco
                src="bell.webp"
                className="absolute left-2 top-1/2 z-0 -translate-y-1/2"
                imgClassName="h-12 w-auto"
                motion="swing"
                tilt={26}
                swing={16}
                duration="2s"
                patrol={210}
                patrolDuration="8.5s"
              />
            )}

            <div className="relative z-10">
              <SectionTitle english="ABOUT US" korean="저희를 소개합니다" />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 md:gap-4 items-stretch">
            {/* 신랑 카드 */}
            <div ref={groomRef}>
              {data.groomInfo ? (
                <PhotoCard info={data.groomInfo} xmasLights />
              ) : (
                <div className="rounded-2xl border border-dashed border-neutral-200 bg-white" />
              )}
            </div>

            {/* 신부 카드 */}
            <div ref={brideRef}>
              {data.brideInfo ? (
                <PhotoCard info={data.brideInfo} xmasLights />
              ) : (
                <div className="rounded-2xl border border-dashed border-neutral-200 bg-white" />
              )}
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}

export const CoupleIntroSection = memo(CoupleIntroSectionBase);