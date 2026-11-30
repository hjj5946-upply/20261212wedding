import { useEffect, useRef } from "react";

/**
 * 눈 파티클 캔버스.
 *
 * 원래 `HeroSection` 안에 있던 훅을 공용으로 뺐다. 히어로(사진 위 흰 눈)와
 * 본문 오버레이(흰 배경 위 은회색 눈)가 **같은 엔진**을 쓰기 위한 것이라,
 * 물리(바람·흔들림·수명·재투입)는 건드리지 말 것.
 *
 * 색을 뺀 이유: 본문은 배경이 흰색이라 흰 눈이 아예 안 보인다. 그래서
 * `rgb`/`haloAlpha` 만 호출부에서 바꿀 수 있게 열어 뒀다.
 *
 * `active` 는 바깥에서 루프를 끌 수 있는 스위치다(예: 히어로 구간에서는 본문 눈을
 * 멈춘다). **파티클을 다시 만들지 않도록 ref 로만 읽는다.**
 */
export function useSnowCanvas<T extends HTMLElement>(
  containerRef: React.RefObject<T | null>,
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  opts?: {
    count?: number;
    rMin?: number;
    rMax?: number;
    vyMin?: number;
    vyMax?: number;
    vxMin?: number;
    vxMax?: number;
    swingMin?: number;
    swingMax?: number;
    windMul?: number;
    alpha?: number;
    /** "R,G,B" 형식. 기본은 흰색 */
    rgb?: string;
    /** 눈 주변 번짐의 불투명도 */
    haloAlpha?: number;
    /**
     * 번짐만 다른 색으로 ("R,G,B").
     * 흰 배경 위에 **순백 눈**을 그릴 때 쓴다. 알맹이는 흰색 그대로 두고
     * 가장자리에만 옅은 회색을 깔아야 형태가 보인다.
     * 지정하지 않으면 히어로와 똑같은 기존 그리기(번짐도 같은 색)를 쓴다.
     */
    haloRgb?: string;
  },
  active = true
) {
  const activeRef = useRef(active);
  const syncRef = useRef<(() => void) | null>(null);

  // active 가 바뀌면 파티클은 그대로 두고 루프만 켜고 끈다
  useEffect(() => {
    activeRef.current = active;
    syncRef.current?.();
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    const speedMul = prefersReduce ? 0.35 : 1;

    let cw = 1;
    let ch = 1;
    let dpr = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextCw = Math.max(1, Math.floor(rect.width));
      const nextCh = Math.max(1, Math.floor(rect.height));
      const nextDpr = Math.max(1, window.devicePixelRatio || 1);

      // canvas.width 에 대입하면 크기가 같아도 버퍼가 새로 잡히고 화면이 지워진다.
      // 인앱 브라우저는 바가 접힐 때마다 ResizeObserver 를 때리므로 반드시 걸러낸다.
      if (nextCw === cw && nextCh === ch && nextDpr === dpr) return;

      cw = nextCw;
      ch = nextCh;
      dpr = nextDpr;

      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    requestAnimationFrame(resize);
    const late = window.setTimeout(resize, 250);

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    type Flake = {
      x: number;
      y: number;
      r: number;
      vy: number;
      vx: number;
      swing: number;
      phase: number;
      life: number;
    };

    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    const count = opts?.count ?? 70;
    const rMin = opts?.rMin ?? 0.8;
    const rMax = opts?.rMax ?? 3.6;
    const vyMin = opts?.vyMin ?? 20;
    const vyMax = opts?.vyMax ?? 55;
    const vxMin = opts?.vxMin ?? -12;
    const vxMax = opts?.vxMax ?? 12;
    const swingMin = opts?.swingMin ?? 18;
    const swingMax = opts?.swingMax ?? 65;
    const windMul = opts?.windMul ?? 1;
    const alpha = opts?.alpha ?? 0.92;
    const rgb = opts?.rgb ?? "255,255,255";
    const haloAlpha = opts?.haloAlpha ?? 0.15;
    const haloRgb = opts?.haloRgb ?? null;

    const flakes: Flake[] = Array.from({ length: count }).map(() => ({
      x: rand(0, cw),
      y: rand(0, ch),
      r: rand(rMin, rMax),
      vy: rand(vyMin, vyMax),
      vx: rand(vxMin, vxMax),
      swing: rand(swingMin, swingMax),
      phase: rand(0, Math.PI * 2),
      life: rand(3.5, 9.5),
    }));

    const reset = (f: Flake) => {
      const side = Math.random();
      if (side < 0.65) {
        f.x = rand(0, cw);
        f.y = -rand(10, 120);
      } else if (side < 0.825) {
        f.x = -rand(10, 80);
        f.y = rand(0, ch * 0.7);
      } else {
        f.x = cw + rand(10, 80);
        f.y = rand(0, ch * 0.7);
      }
      f.r = rand(rMin, rMax);
      f.vy = rand(vyMin, vyMax);
      f.vx = rand(vxMin, vxMax);
      f.swing = rand(swingMin, swingMax);
      f.phase = rand(0, Math.PI * 2);
      f.life = rand(3.5, 9.5);
    };

    const draw = (f: Flake) => {
      // 번짐 색이 따로 지정된 경우: 바깥에서 안쪽으로 옅은 테를 두 겹 깔고
      // 그 위에 알맹이를 올린다. shadowBlur 는 파티클 70개 × 매 프레임이라 안 쓴다.
      if (haloRgb) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${haloRgb},${haloAlpha * 0.45})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 1.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${haloRgb},${haloAlpha})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb},${alpha})`;
        ctx.fill();
        return;
      }

      // 기본(히어로): 예전 그대로
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb},${alpha})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb},${haloAlpha})`;
      ctx.fill();
    };

    let raf = 0;
    let running = false;
    let last = performance.now();
    let t = 0;

    const tick = (now: number) => {
      if (!running) return;

      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      t += dt;

      ctx.clearRect(0, 0, cw, ch);

      const wind =
        (Math.sin(t * 0.6) * 18 +
          Math.sin(t * 1.15) * 10 +
          Math.sin(t * 2.3) * 4) *
        windMul;

      for (const f of flakes) {
        const sway = Math.sin(t * 2.4 + f.phase) * f.swing;
        f.x += ((f.vx + wind) * dt + sway * dt) * speedMul;
        f.y += f.vy * dt * speedMul;
        f.life -= dt * speedMul;

        if (f.y > ch + 90 || f.x < -120 || f.x > cw + 120 || f.life <= 0)
          reset(f);

        draw(f);
      }

      raf = requestAnimationFrame(tick);
    };

    // 화면에서 벗어나거나 탭이 백그라운드로 가면 루프를 멈춘다
    // (보이는 결과는 동일, CPU/배터리 소모 제거).
    const start = () => {
      if (running) return;
      running = true;
      last = performance.now(); // 멈춘 동안의 시간 점프 방지
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    let visible = true;

    const sync = () => {
      if (visible && !document.hidden && activeRef.current) start();
      else stop();
    };
    syncRef.current = sync;

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0 }
    );
    io.observe(container);

    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      stop();
      syncRef.current = null;
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      ro.disconnect();
      window.clearTimeout(late);
    };
  }, [containerRef, canvasRef]);
}
