import { asset } from "../utils/asset";
import { useInView } from "../utils/useInView";

type Motion = "swing" | "spin" | "none";

type Props = {
  /** public/images 기준 파일명. 예: "bell.webp" */
  src: string;
  /** 위치·정렬 담당. 예: "absolute left-8 top-1/2 -translate-y-1/2" */
  className?: string;
  /** 이미지 크기 담당. 예: "h-12 w-auto" */
  imgClassName?: string;
  /**
   * - `swing` : 매달린 것처럼 좌우로 흔들린다(회전축은 이미지 **위쪽 가운데**).
   * - `spin`  : 제자리에서 천천히 한 바퀴 돈다(눈결정처럼).
   * - `none`  : 움직이지 않는다.
   */
  motion?: Motion;
  /** 멈춰 있을 때의 기본 기울기(deg). 흔들림은 이 각도를 **중심으로** 일어난다. */
  tilt?: number;
  /** swing 진폭(deg) */
  swing?: number;
  /** 한 주기 길이. 예: "2.6s" */
  duration?: string;
  /** 0 이 아니면 좌우로 이 거리(px)만큼 천천히 왕복한다. */
  patrol?: number;
  patrolDuration?: string;
};

/**
 * 12월 시즌 이미지 장식.
 *
 * **섹션에 들어왔을 때만** 움직인다. 화면 밖에서는 애니메이션을 걸지 않아
 * 스크롤 중 불필요한 합성 작업이 생기지 않는다.
 *
 * 구조가 3겹인 이유 — CSS 애니메이션의 `transform` 은 Tailwind 의 `-translate-y-1/2`
 * 같은 유틸리티를 **통째로 덮어쓴다.** 그래서 역할을 나눠 놓았다.
 *   바깥 div : 절대배치 + 정렬 (translate 유틸리티)
 *   가운데 div: 좌우 왕복 (translateX 애니메이션)
 *   img      : 회전 (rotate 애니메이션)
 */
export function XmasDeco({
  src,
  className = "",
  imgClassName = "",
  motion = "swing",
  tilt = 0,
  swing = 12,
  duration,
  patrol = 0,
  patrolDuration,
}: Props) {
  const { ref, inView } = useInView<HTMLDivElement>(0.2);

  const vars = {
    "--xmas-tilt": `${tilt}deg`,
    "--xmas-swing": `${swing}deg`,
    ...(duration ? { "--xmas-dur": duration } : null),
  } as React.CSSProperties;

  const patrolVars = {
    "--xmas-patrol": `${patrol}px`,
    ...(patrolDuration ? { "--xmas-patrol-dur": patrolDuration } : null),
  } as React.CSSProperties;

  return (
    <div ref={ref} aria-hidden className={["pointer-events-none", className].join(" ")}>
      <div
        className={inView && patrol ? "xmas-deco-patrol" : ""}
        style={patrol ? patrolVars : undefined}
      >
        <img
          src={asset(`images/${src}`)}
          alt=""
          className={[
            imgClassName,
            "xmas-deco",
            inView && motion !== "none" ? `xmas-deco-${motion}` : "",
          ].join(" ")}
          style={vars}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </div>
    </div>
  );
}
