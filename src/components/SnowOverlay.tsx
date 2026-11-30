import { useEffect, useRef, useState } from "react";
import { useSnowCanvas } from "../utils/useSnowCanvas";
import { useStableViewportHeight } from "../utils/useStableViewportHeight";

/**
 * 본문용 눈 레이어.
 *
 * **히어로와 같은 눈 엔진**(`useSnowCanvas`)을 쓴다. 파티클 수·속도·바람·흔들림이
 * 전부 히어로와 동일하고, 딱 하나 색만 다르다.
 *
 * ⚠️ 눈 알맹이는 **순백(255,255,255)** 이다. 히어로와 같은 흰 눈이다.
 *    다만 본문은 배경이 흰색이라 순백만으로는 형태가 전혀 안 보여서,
 *    **가장자리 번짐에만** 옅은 회색(haloRgb)을 두 겹 깔아 윤곽을 남긴다.
 *    회색빛이 더 싫으면 haloAlpha 를 낮추면 된다(0 이면 완전히 사라진다).
 *
 * 구현 메모:
 * - 히어로 구간에서는 `active=false` 로 **루프를 멈춘다.** 히어로엔 이미 눈이 있어서
 *   겹치면 과해지고, 인트로 직후라 가장 무거운 구간이기도 하다.
 * - 높이를 `inset-0` 대신 `useStableViewportHeight()` 의 px 로 고정한다. 인앱
 *   브라우저에서 바가 접힐 때마다 캔버스 버퍼가 새로 잡혀 화면이 깜빡이는 걸 막는다.
 * - 클릭을 막지 않도록 `pointer-events-none` 이 필수다.
 * - 431px 이상에서 `#root` 가 430px 프레임으로 고정되므로 `.mobile-fixed-overlay` 를
 *   같이 붙여야 눈이 프레임 밖으로 새지 않는다.
 */
export function SnowOverlay() {
  const stableHeight = useStableViewportHeight();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [active, setActive] = useState(false);

  useSnowCanvas(
    containerRef,
    canvasRef,
    {
      // 히어로와 같은 값. 색과 불투명도만 흰 배경에 맞춰 조정했다.
      count: 70,
      rMin: 0.8,
      rMax: 3.6,
      vyMin: 18,
      vyMax: 50,
      vxMin: -10,
      vxMax: 10,
      swingMin: 14,
      swingMax: 55,
      windMul: 0.9,
      rgb: "255,255,255",
      alpha: 1,
      haloRgb: "148,163,184",
      haloAlpha: 0.1,
    },
    active
  );

  // 히어로를 지나면 켠다. FloatingCTA 와 같은 패턴(passive + rAF 스로틀)을 쓴다.
  useEffect(() => {
    const threshold = stableHeight * 0.55;
    let raf = 0;

    const update = () => {
      raf = 0;
      setActive(window.scrollY > threshold);
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [stableHeight]);

  return (
    <div
      ref={containerRef}
      aria-hidden
      className={[
        "pointer-events-none fixed left-0 top-0 z-30 w-full mobile-fixed-overlay",
        "overflow-hidden",
        "transition-opacity duration-700",
        active ? "opacity-100" : "opacity-0",
      ].join(" ")}
      style={{ height: `${stableHeight}px` }}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
