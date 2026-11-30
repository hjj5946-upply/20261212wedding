// src/sections/HeroSection.tsx
import { memo, useEffect, useRef } from "react";
import { gsap } from "gsap";
import type { WeddingConfig } from "../config/wedding";
import { asset } from "../utils/asset";
import { PhotoGuard } from "../components/PhotoGuard";
import { useStableViewportHeight } from "../utils/useStableViewportHeight";
import { useSnowCanvas } from "../utils/useSnowCanvas";
import { isBgmPlaying, playBgm } from "../utils/bgm";

type Props = {
  data: WeddingConfig;
  onShare: () => void;
};

// ─────────────────────────────────────────────
// HeroSection
// ─────────────────────────────────────────────
const HERO_IMG = asset("images/main_img.webp");

function HeroSectionBase({ data: _data }: Props) {
  const heroImg = HERO_IMG;

  // 뷰포트 단위(100svh)로 두면 카카오 인앱 브라우저에서 바가 접힐 때마다
  // 섹션 높이가 변해 배경/원본 이미지가 같이 늘었다 줄었다 한다. px 로 고정한다.
  const stableHeight = useStableViewportHeight();

  const sectionRef = useRef<HTMLElement | null>(null);
  const snowRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // 눈 파티클
  useSnowCanvas(sectionRef, snowRef, {
    count: 70,
    rMin: 0.8,
    rMax: 3.6,
    vyMin: 18,
    vyMax: 50,
    vxMin: -10,
    vxMax: 10,
    swingMin: 14,
    swingMax: 55,
    alpha: 0.75,
    windMul: 0.9,
  });

  // ── GSAP: 배경 이미지 + 눈 페이드인 ──────────
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      // 배경 이미지: Ken Burns
      tl.from(imgRef.current, {
        scale: 1.08,
        duration: 2.4,
      }, 0);

      // 눈: 서서히 등장
      tl.from(snowRef.current, {
        opacity: 0,
        duration: 2.0,
      }, 0.8);

    }, sectionRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (isBgmPlaying()) return;

    const tryPlay = () => {
      if (isBgmPlaying()) return;
      playBgm().catch(() => { });
    };

    document.addEventListener("touchend", tryPlay, { once: true });
    document.addEventListener("click", tryPlay, { once: true });

    return () => {
      document.removeEventListener("touchend", tryPlay);
      document.removeEventListener("click", tryPlay);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative h-[100svh] w-full overflow-hidden"
      style={{ height: `${stableHeight}px` }}
    >

      {/* 배경 이미지 */}
      {/* <img
        ref={imgRef}
        src={heroImg}
        alt="Wedding"
        className="absolute inset-0 h-full w-full object-contain"
        // ✅ object-contain: 이미지 전체가 잘리지 않고 보임
        // 양옆 잘림이 싫으면 object-contain, 꽉 채우려면 object-cover
        loading="eager"
        decoding="async"
      /> */}

      {/* 블러 배경 이미지 */}
      <img
        src={heroImg}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-80"
        decoding="async"
      />

      {/* 원본 이미지 (같은 URL이므로 요청은 1회) */}
      <img
        ref={imgRef}
        src={heroImg}
        alt="Wedding"
        className="absolute inset-0 h-full w-full object-contain"
        loading="eager"
        decoding="async"
        fetchPriority="high"
      />

      {/* 길게 눌러 저장 차단. 이 섹션엔 조작 UI가 없어 전체를 덮어도 된다. */}
      <PhotoGuard className="z-[6]" />

      {/* 눈 캔버스 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-[90%] overflow-hidden">
        <canvas ref={snowRef} className="h-full w-full" />
      </div>

      {/* ── 주석처리: 상단 "The Wedding Of" 문구 ──
      <div ref={topBlockRef} className="absolute inset-x-0 top-0 z-10 pt-[max(env(safe-area-inset-top),80px)]">
        <div className="mx-auto max-w-md px-5">
          <TheWeddingOfTitle />
        </div>
      </div>
      ── */}

      {/* ── 주석처리: 하단 이름 · 날짜 · 장소 ──
      <div className="absolute inset-x-0 bottom-0 z-10 pb-[max(env(safe-area-inset-bottom),60px)]">
        <div className="mx-auto max-w-md px-5">
          <div className="text-center">
            <div ref={labelRef} className="text-[11px] tracking-[0.35em] text-white/70">
              GROOM · BRIDE
            </div>
            <h1 ref={nameRef} className="text-white" style={{ fontFamily: '"Dancing Script","Allura","Parisienne",cursive', fontSize: "32px" }}>
              JeongJun & SongHee
            </h1>
            <div ref={metaRef} className="mt-8">
              <div>{data.ceremony.dateText}</div>
              <div>{data.ceremony.venueName}</div>
            </div>
          </div>
        </div>
      </div>
      ── */}

    </section>
  );
}

export const HeroSection = memo(HeroSectionBase);