import { WEDDING } from "../config/wedding";

/**
 * 크리스마스 시즌 판정.
 *
 * - 기간은 `wedding.ts` 의 `christmas.startISO ~ endISO` 다. **끝 시각이 되면 꺼진다.**
 * - 두 값 모두 `+09:00` 이 박힌 ISO 문자열이라, 하객 기기의 타임존·시계 설정과
 *   무관하게 "한국 시간" 기준으로 켜지고 꺼진다. (해외 접속 시 하루 밀리던 문제를
 *   `InfoSection` 의 달력에서 이미 겪었다 — 같은 원칙을 따른다.)
 * - `?xmas=1` / `?xmas=0` 으로 강제 on/off 할 수 있다. **시즌 시작 전에 실기기로
 *   미리 확인하거나, 켜진 뒤 문제가 보일 때 바로 끄고 비교하는 용도다.**
 *
 * 모듈 로드 시 한 번만 계산한다. 페이지를 열어둔 채로 시작/종료 시각을 넘기면
 * 다시 열 때까지 반영되지 않지만, 청첩장 세션은 짧아서 문제가 되지 않는다.
 */
function readForced(): boolean | null {
  const v = new URLSearchParams(window.location.search).get("xmas");
  if (v === "1") return true;
  if (v === "0") return false;
  return null;
}

function compute(): boolean {
  const forced = readForced();
  if (forced !== null) return forced;

  const season = WEDDING.christmas;
  if (!season) return false;

  const start = new Date(season.startISO).getTime();
  const end = new Date(season.endISO).getTime();
  // 날짜 문자열이 깨져 있으면 조용히 평상시 화면으로 둔다(시즌 장식이 안 켜질 뿐).
  if (Number.isNaN(start) || Number.isNaN(end)) return false;

  const now = Date.now();
  return now >= start && now < end;
}

export const IS_XMAS = compute();
