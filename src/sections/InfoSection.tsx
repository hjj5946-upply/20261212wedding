import { memo, useEffect, useMemo, useState } from "react";
import type { WeddingConfig } from "../config/wedding";
import { Section } from "../components/Section";
import { useInView } from "../utils/useInView";
import { IS_XMAS } from "../utils/season";
import { SnowflakeMark } from "../components/ChristmasOrnaments";
import { useStableViewportHeight } from "../utils/useStableViewportHeight";

type Props = { data: WeddingConfig };

const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"];
const SPRING_DOTS = Array.from({ length: 19 }, (_, i) => i);

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function clamp0(n: number) {
  return Math.max(0, n);
}

const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000; // Asia/Seoul (DST 없음)

/** 하객의 기기 타임존과 무관하게 "한국 시간 기준" 연/월/일을 읽는다. */
function kstYmd(d: Date) {
  const k = new Date(d.getTime() + KST_OFFSET_MS);
  return { year: k.getUTCFullYear(), month: k.getUTCMonth() + 1, day: k.getUTCDate() };
}

/** 해당 시각이 속한 한국 날짜의 자정(00:00 KST)을 epoch ms로 반환. */
function kstStartOfDay(d: Date) {
  return Math.floor((d.getTime() + KST_OFFSET_MS) / DAY_MS) * DAY_MS - KST_OFFSET_MS;
}

/**
 * D-day는 "한국 날짜 기준 며칠 남았는지"(자정 → 자정)로 센다.
 * 예식 시각(13:20)까지의 잔여 시간을 86400으로 나누면 오후에 접속한 하객에게
 * 하루가 깎여 보이므로(예: 117일 → 116일) 날짜 차이로 계산한다.
 * 시/분/초는 D-day가 하루 줄어들 때까지(=한국 시간 다음 자정)를 세고,
 * 예식 당일에는 예식 시각까지를 센다.
 */
function diffParts(target: Date, now: Date) {
  const days = clamp0(Math.round((kstStartOfDay(target) - kstStartOfDay(now)) / DAY_MS));
  const tickTo = days > 0 ? kstStartOfDay(now) + DAY_MS : target.getTime();

  const totalSec = Math.floor(clamp0(tickTo - now.getTime()) / 1000);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

/**
 * 청첩장이 보여줄 단계. 경계는 **전부 한국시간 기준**이다.
 *
 *  - "before" : 예식 시각(2026-12-12 13:20) 전 → 남은 시간 카운트다운
 *  - "today"  : 예식 시각 ~ 그날 자정 → "오늘 부부가 되었습니다"
 *  - "after"  : 다음 날 00:00 부터 → "부부가 된 지 N일"
 *
 * 식이 끝난 오후에 들어온 하객에게 카운트다운이 계속 보이지 않게 하려고
 * "당일"의 기준을 자정이 아니라 **예식 시각**으로 잡았다.
 */
/**
 * 미리보기용 "지금" 덮어쓰기.
 *
 * 예식 전/당일/이후 화면은 날짜가 와야만 볼 수 있어서, 쿼리로 시각을 넣어
 * 세 단계를 미리 확인할 수 있게 했다. 값이 있으면 **시계가 멈춘다**(고정 시각).
 *
 *   ?when=2026-12-12T13:00:00%2B09:00  → 예식 20분 전
 *   ?when=2026-12-12T14:00:00%2B09:00  → 예식 당일, 식 이후
 *   ?when=2026-12-20T10:00:00%2B09:00  → 부부가 된 지 8일
 *
 * (URL 에서 + 는 공백으로 해석되므로 %2B 로 쓰거나 Z 표기를 쓴다)
 */
function readNowOverride(): Date | null {
  const v = new URLSearchParams(window.location.search).get("when");
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

type Phase = "before" | "today" | "after";

function getPhase(target: Date, now: Date): Phase {
  if (now.getTime() < target.getTime()) return "before";
  // 예식일 다음 한국 날짜의 자정
  const nextMidnight = kstStartOfDay(target) + DAY_MS;
  return now.getTime() < nextMidnight ? "today" : "after";
}

/**
 * 예식일로부터 지난 일수(한국 날짜 기준).
 * 12/13 이면 1, 12/14 면 2. 시각이 아니라 날짜 차이라서
 * "13일이 되면 1일째"가 직관대로 맞는다.
 */
function daysSince(target: Date, now: Date) {
  return clamp0(Math.round((kstStartOfDay(now) - kstStartOfDay(target)) / DAY_MS));
}

function buildCalendarGrid(year: number, month1to12: number) {
  const m = month1to12 - 1;
  const first = new Date(year, m, 1);
  const last = new Date(year, m + 1, 0);
  const startWeekday = first.getDay(); // 0=Sun
  const daysInMonth = last.getDate();

  const cells: Array<{ day: number | null; weekday: number }> = [];
  for (let i = 0; i < startWeekday; i++) cells.push({ day: null, weekday: i % 7 });

  for (let d = 1; d <= daysInMonth; d++) {
    const idx = cells.length;
    const weekday = idx % 7;
    cells.push({ day: d, weekday });
  }
  while (cells.length % 7 !== 0) {
    const idx = cells.length;
    cells.push({ day: null, weekday: idx % 7 });
  }

  return { cells };
}

function dateTextClass(weekday: number, day: number | null) {
  if (!day) return "text-transparent";
  // 크리스마스(25일) 빨강
  if (day === 25) return "text-red-500";
  // 일요일 빨강, 토요일 파랑
  if (weekday === 0) return "text-red-500";
  if (weekday === 6) return "text-blue-500";
  return "text-neutral-800";
}

function InfoSectionBase({ data }: Props) {
  const weddingDate = useMemo(() => new Date(data.ceremony.dateISO), [data.ceremony.dateISO]);

  // 이탈 판정이 "완전히 화면 밖"이라 인앱 브라우저의 뷰포트 리사이즈로 뒤집히지 않는다.
  const { ref: rootRef, inView } = useInView<HTMLDivElement>(0.55);

  // min-h-screen(=100vh)을 그대로 두면 바가 접힐 때 섹션이 늘었다 줄었다 한다.
  const stableHeight = useStableViewportHeight();

  // 0: 대기, 1: 인트로 재생, 5: 본문
  const [step, setStep] = useState<0 | 1 | 5>(0);

  // ✅ 기기 타임존이 아니라 한국 시간 기준으로 읽는다.
  //    (해외 접속 시 getDate()가 12월 11일로 밀려 달력 표시가 틀어졌다)
  const { year, month, day } = useMemo(() => kstYmd(weddingDate), [weddingDate]);

  // ✅ year/month가 바뀌면 달력도 다시 생성되어야 함
  const cal = useMemo(() => buildCalendarGrid(year, month), [year, month]);

  // ✅ 인트로 길이를 "문자 수 기반"으로 계산해서 끝나자마자 본문으로 전환
  useEffect(() => {
    if (!inView) {
      setStep(0);
      return;
    }

    setStep(1);

    const topText = "SAT   PM 13:20";
    const bottomText = `${year}. ${pad2(month)}. ${pad2(day)}.`;

    const topStepMs = 65;
    const bottomStepMs = 55;
    const charDur = 600; // StaggerText duration-600과 일치
    const buffer = 160;  // 아주 짧은 숨

    const topTotal = (topText.length - 1) * topStepMs + charDur;
    const bottomTotal = (bottomText.length - 1) * bottomStepMs + charDur;
    const introTotal = Math.max(topTotal, bottomTotal) + buffer;

    const t = window.setTimeout(() => setStep(5), introTotal);
    return () => window.clearTimeout(t);
  }, [inView, year, month, day]);

  const titleLogoSrc: string | null = null;
  const titleText = "WEDDING DAY";

  return (
    <Section className="p-0">
      <div
        ref={rootRef}
        className={[
          "relative w-full min-h-screen overflow-hidden",
          "bg-white", // ✅ 내용화면은 처음부터 끝까지 흰색 베이스
        ].join(" ")}
        style={{ minHeight: `${stableHeight}px` }}
      >
        {/* ✅ 인트로: 그린 배경은 오버레이에만 존재 */}
        <div
          className={[
            "absolute inset-0 flex items-center justify-center pointer-events-none",
            "bg-[#9ee084]",
            "transition-opacity duration-700 ease-out", // ✅ 효과 끝나면 바로 스르르 사라짐
            step === 1 ? "opacity-100" : "opacity-0",
          ].join(" ")}
        >
          <div className="text-center">
            <div className="text-xl tracking-[0.20em] text-neutral-800">
              <StaggerText text={"SAT   PM 13:20"} direction="down" start={step === 1} stepMs={65} />
            </div>

            <div className="mt-5 text-4xl font-semibold tracking-[0.06em] text-neutral-900">
              <StaggerText
                text={`${year}. ${pad2(month)}. ${pad2(day)}.`}
                direction="up"
                start={step === 1}
                stepMs={55}
              />
            </div>
          </div>
        </div>

        {/* ✅ 본문: 흰 배경 위에서 스르르 나타남 */}
        <div
          className={[
            "relative min-h-screen flex flex-col items-center justify-center",
            "transition-all duration-800 ease-out", // ✅ 1100 -> 800 (더 자연스럽게 빠름)
            step === 5 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3",
          ].join(" ")}
          style={{ minHeight: `${stableHeight}px` }}
        >
          <div className="w-full max-w-md px-5 text-center">
            {/* 타이틀 */}
            <div className="flex justify-center">
              {titleLogoSrc ? (
                <img src={titleLogoSrc} alt="wedding day" className="h-12 w-auto" loading="lazy" draggable={false} />
              ) : (
                <div className="text-2xl font-semibold tracking-[0.22em] text-neutral-900">{titleText}</div>
              )}
            </div>

            <div className="mt-10 text-sm text-neutral-700">2026년 12월 12일 토요일 | 오후 1시 20분</div>
            <div className="mt-2 text-sm text-neutral-500">Saturday, Dec 12 . 2026 | PM 13:20</div>

            {/* 달력 */}
            <div className="mt-12 mx-auto w-full">
              {/* 스프링 */}
              <div className="mb-4 flex justify-center gap-2">
                {SPRING_DOTS.map((i) => (
                  <span key={i} className="inline-block h-2 w-3 rounded-full border border-neutral-300 bg-white" />
                ))}
              </div>

              {/* 헤더 */}
              <div className="flex items-center justify-center gap-2 text-sm font-medium text-neutral-900">
                {IS_XMAS && <SnowflakeMark size={10} />}
                <span>
                  {year}. {pad2(month)}
                </span>
                {IS_XMAS && <SnowflakeMark size={10} />}
              </div>

              {/* 요일 */}
              <div className="mt-3 grid grid-cols-7 gap-1 text-[12px]">
                {WEEKDAYS_KO.map((w, idx) => (
                  <div
                    key={w}
                    className={[
                      "py-1",
                      idx === 0 ? "text-red-500" : idx === 6 ? "text-blue-500" : "text-neutral-500",
                    ].join(" ")}
                  >
                    {w}
                  </div>
                ))}
              </div>

              {/* 날짜 셀 (배경 없음) */}
              <div className="mt-1 grid grid-cols-7 gap-1">
                {cal.cells.map((c, idx) => {
                  const isHit = c.day === day;
                  const textCls = dateTextClass(c.weekday, c.day);

                  return (
                    <div key={idx} className="relative h-9 rounded-lg flex items-center justify-center text-sm">
                      <span className={[c.day ? textCls : "text-transparent", isHit ? "font-semibold" : ""].join(" ")}>
                        {c.day ?? "."}
                      </span>

                      {/* 결혼 날짜 링 */}
                      {/* 결혼 날짜 표시.
                          12월 시즌에는 같은 자리에 **천천히 도는 점선 링**을 쓴다.
                          CSS border 로는 점선을 돌릴 수 없어서 SVG stroke-dasharray 로 그린다.
                          절대배치 + 부모의 flex 가운데 정렬 덕에 위치는 실선 링과 동일하다. */}
                      {isHit &&
                        (IS_XMAS ? (
                          <>
                            {/* 바깥으로 퍼지며 사라지는 파동 */}
                            <svg
                              className="xmas-ring-ripple pointer-events-none absolute h-8 w-8"
                              viewBox="0 0 32 32"
                              fill="none"
                              aria-hidden
                            >
                              <circle cx="16" cy="16" r="15.2" stroke="#2fa833" strokeWidth="1" />
                            </svg>

                            {/* 도는 점선 링.
                                원주(2π×15.2 ≈ 95.5)를 12등분한 7.9587 에 점선+간격을 맞춰
                                한 바퀴가 딱 떨어지게 했다. 안 맞추면 이음매가 보인다. */}
                            <svg
                              className="xmas-ring pointer-events-none absolute h-8 w-8"
                              viewBox="0 0 32 32"
                              fill="none"
                              aria-hidden
                            >
                              <circle
                                cx="16"
                                cy="16"
                                r="15.2"
                                stroke="#2fa833"
                                strokeWidth="1.1"
                                strokeDasharray="3.6 4.3587"
                                strokeLinecap="round"
                              />
                            </svg>
                          </>
                        ) : (
                          <span className="absolute h-8 w-8 rounded-full border border-[#2fa833]/90" />
                        ))}
                    </div>
                  );
                })}
              </div>

              {/* 아래 구분선 */}
              <div className="mt-3 h-px w-full bg-neutral-200" />
            </div>

            {/* D-day 카드 + 남은 일수 문구 (1초마다 이 부분만 갱신) */}
            <Countdown target={weddingDate} running={step === 5} />
          </div>
        </div>
      </div>
    </Section>
  );
}

export const InfoSection = memo(InfoSectionBase);

/**
 * 1초 간격 갱신을 이 컴포넌트로 격리한다.
 * 예전에는 setNow가 InfoSection 전체(달력 42칸 + 스프링 19개 + 인트로 문자열)를
 * 매초 다시 렌더했다. 출력 DOM 구조는 이전과 동일하다.
 */
function Countdown({ target, running }: { target: Date; running: boolean }) {
  // ?when= 이 있으면 그 시각으로 고정한다(미리보기). 없으면 실제 현재 시각.
  const override = useMemo(() => readNowOverride(), []);
  const [now, setNow] = useState(() => override ?? new Date());

  useEffect(() => {
    if (!running || override) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [running, override]);

  const { days, hours, minutes, seconds } = useMemo(
    () => diffParts(target, now),
    [target, now]
  );

  const phase = getPhase(target, now);
  const { year, month, day } = kstYmd(target);

  // ── 예식 당일, 식이 시작된 뒤 ──
  if (phase === "today") {
    return (
      <>
        <div className="mt-10 rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
          <div className="text-[11px] tracking-[0.3em] text-neutral-600">JUST MARRIED</div>
          <div className="mt-3 text-3xl font-semibold tracking-[0.06em] text-neutral-900">
            {year}. {pad2(month)}. {pad2(day)}.
          </div>
        </div>

        <div className="mt-14 whitespace-pre-line text-sm leading-7 text-neutral-700">
          {"오늘, 정준 ♥ 송희 두 사람이 부부가 되었습니다.\n함께해 주신 모든 분들께 진심으로 감사드립니다."}
        </div>
      </>
    );
  }

  // ── 예식 다음 날부터 ──
  if (phase === "after") {
    const together = daysSince(target, now);
    return (
      <>
        <div className="mt-10 rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
          <div className="text-[11px] tracking-[0.3em] text-neutral-600">DAYS TOGETHER</div>
          <div className="mt-3 text-4xl font-semibold text-neutral-900">{together}</div>
        </div>

        <div className="mt-14 whitespace-pre-line text-sm leading-7 text-neutral-700">
          정준 ♥ 송희, 부부가 된 지{" "}
          <span className="font-semibold text-neutral-900">{together}</span>일째입니다.
          {"\n함께해 주신 모든 분들, 오래도록 기억하겠습니다."}
        </div>
      </>
    );
  }

  // ── 예식 전 (기존과 동일) ──
  return (
    <>
      <div className="mt-10 grid grid-cols-4 gap-3">
        <CountdownCard label="DAYS" value={days} />
        <CountdownCard label="HOURS" value={hours} />
        <CountdownCard label="MINUTES" value={minutes} />
        <CountdownCard label="SECONDS" value={seconds} />
      </div>

      <div className="mt-14 text-sm text-neutral-700">
        정준 ♥ 송희 결혼식이 <span className="font-semibold text-neutral-900">{days}</span>일 남았습니다.
      </div>
    </>
  );
}
function CountdownCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center border border-neutral-200 shadow-sm">
      <div className="text-[11px] tracking-widest text-neutral-600">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-neutral-900">{String(value).padStart(2, "0")}</div>
    </div>
  );
}

function StaggerText({
  text,
  direction,
  start,
  stepMs = 70,
  className,
}: {
  text: string;
  direction: "down" | "up";
  start: boolean;
  stepMs?: number;
  className?: string;
}) {
  const chars = Array.from(text);

  return (
    <span className={["inline-flex", className ?? ""].join(" ")}>
      {chars.map((ch, i) => (
        <span
          key={i}
          className={[
            "inline-block",
            "transition-all ease-out",
            "duration-600",
            start
              ? "opacity-100 translate-y-0"
              : direction === "down"
                ? "opacity-0 -translate-y-5"
                : "opacity-0 translate-y-5",
          ].join(" ")}
          style={{ transitionDelay: `${i * stepMs}ms` }}
        >
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </span>
  );
}
