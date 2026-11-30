/**
 * 12월 시즌 장식 모음 (SVG only — 이미지 자산을 쓰지 않아 추가 전송량이 0).
 *
 * 선 두께 1 / round cap / 그린 계열(#6ba339·#91c45e)은 `MessageSection` 의 기존
 * 나뭇잎 디바이더와 같은 값이다. 톤을 깨지 않으려면 이 값을 유지할 것.
 * 빨강은 `InfoSection` 달력의 `text-red-500` 과 같은 #ef4444 만 포인트로 쓴다.
 *
 * 켜고 끄는 판단은 각 섹션에서 `IS_XMAS`(src/utils/season.ts)로 한다.
 * 이 파일은 "그리기"만 담당한다.
 */

const GREEN_DARK = "#6ba339";
const GREEN_LIGHT = "#91c45e";
const BERRY = "#ef4444";
const SILVER = "#94A3B8";

/**
 * 호랑가시나무(홀리) 잎 한 장.
 *
 * 아래 중앙(19.8, 21)에서 좌상단(11, 5)으로 뻗는 축을 따라 양쪽 가장자리에
 * 가시와 홈을 번갈아 찍은 닫힌 외곽선이다. 32px 로 줄여도 "홀리"로 읽히는
 * 최소 톱니 수가 한쪽 7개라, 점을 더 줄이면 그냥 뾰족한 잎이 된다.
 */
const HOLLY_LEAF =
  "M19.8 21 L20.9 17.8 L18.7 16.4 L19.9 13.1 L16.5 12.4 L17 9.5 L13.9 8.6 " +
  "L13.1 6.5 L11 5 L11.1 7.5 L12.5 9.4 L11.6 12.5 L14.3 13.6 L13.1 16.9 " +
  "L16.5 17.6 L16.5 20.2 Z";

const BERRIES = [
  { cx: 21, cy: 21.4, r: 1.2 },
  { cx: 19.2, cy: 22.6, r: 1.05 },
  { cx: 22.8, cy: 22.6, r: 1.05 },
];

/**
 * 잎 2장 + 열매 3알. **좌표계는 42×24 기준**이며 `<svg>` 안에서만 쓴다.
 * 오른쪽 잎은 x=21 기준 미러링(translate(42) + scale(-1,1) → x ↦ 42 - x)이라
 * 같은 path 를 재사용한다.
 */
function HollySprig({ strokeWidth }: { strokeWidth: number }) {
  return (
    <>
      <path
        d={HOLLY_LEAF}
        stroke={GREEN_DARK}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <g transform="translate(42 0) scale(-1 1)">
        <path
          d={HOLLY_LEAF}
          stroke={GREEN_LIGHT}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
      {BERRIES.map((b, i) => (
        <circle key={i} cx={b.cx} cy={b.cy} r={b.r} fill={BERRY} />
      ))}
    </>
  );
}

/**
 * 디바이더 가운데에 들어가는 홀리 문양.
 *
 * ⚠️ 렌더 크기(52×32)와 viewBox(42×24)는 기존 나뭇잎 문양과 **같게 유지**한다.
 *    디바이더 양옆 선이 flex-1 이라, 크기가 변하면 선 길이도 같이 변한다.
 */
export function HollyMotif({ className = "" }: { className?: string }) {
  return (
    <svg
      width="52"
      height="32"
      viewBox="0 0 42 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <HollySprig strokeWidth={1} />
    </svg>
  );
}

/**
 * 코너용 홀리 가지.
 *
 * ⚠️ 현재 **쓰는 곳이 없다**(인사말 섹션 좌상단·우하단에 넣었다가 뺐다).
 *    되살리려면 원하는 모서리에 absolute 로 붙이면 된다. 우하단은 rotate-180.
 *
 * 같은 문양을 135° 돌려(잎이 우하단으로 뻗고 열매가 모서리에 온다) 3.4배로 키웠다.
 * viewBox 는 회전·확대된 결과의 실제 bounding box 라 여백 없이 모서리에 붙는다.
 * 숫자를 바꾸려면 bbox 도 같이 다시 계산해야 하므로, 크기 조절은 width/height 로 할 것.
 */
export function HollyCorner({ className = "" }: { className?: string }) {
  return (
    <svg
      width="79"
      height="75"
      viewBox="54.3 55 78.7 74.6"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <g opacity="0.5" transform="scale(3.4) rotate(135 21 20)">
        <HollySprig strokeWidth={0.5} />
      </g>
    </svg>
  );
}

/** 섹션 제목 가운데에 끼우는 작은 눈결정. */
export function SnowflakeMark({ size = 12, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <g stroke={SILVER} strokeWidth="1" strokeLinecap="round">
        {/* 축 1개 + 끝의 작은 가지를 60°씩 돌려 6방향을 만든다 */}
        {[0, 60, 120].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 7 7)`}>
            <line x1="7" y1="1.6" x2="7" y2="12.4" />
            <line x1="7" y1="3.4" x2="5.3" y2="2.1" />
            <line x1="7" y1="3.4" x2="8.7" y2="2.1" />
            <line x1="7" y1="10.6" x2="5.3" y2="11.9" />
            <line x1="7" y1="10.6" x2="8.7" y2="11.9" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * 매달린 방울 장식.
 *
 * ⚠️ 현재 **쓰는 곳이 없다**(푸터에 넣었다가 star_mobile.webp 이미지로 교체했다).
 *
 * 홀리를 여러 군데 반복하면 금방 단조로워져서, 푸터는 실루엣이 완전히 다른
 * 모티프를 쓴다. 가로줄 하나에 높이가 제각각인 방울 3개가 걸린 모양이다.
 */
const BAUBLES = [
  { x: 14, cy: 15, r: 4.2, color: BERRY },
  { x: 24, cy: 19, r: 4.8, color: GREEN_DARK },
  { x: 34, cy: 13, r: 3.8, color: SILVER },
];

export function Baubles({ className = "" }: { className?: string }) {
  return (
    <svg
      width="72"
      height="45"
      viewBox="0 0 48 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {/* 방울을 매단 가로줄 */}
      <path d="M5 3.5 H43" stroke={GREEN_DARK} strokeWidth="1" strokeLinecap="round" />

      {BAUBLES.map((b) => {
        // 고리(캡)는 방울 꼭대기에서 2.2 만큼 위에 둔다
        const capY = b.cy - b.r - 2.2;
        return (
          <g key={b.x}>
            <path d={"M" + b.x + " 3.5 V" + capY} stroke={GREEN_LIGHT} strokeWidth="0.9" />
            <rect
              x={b.x - 1.2}
              y={capY}
              width="2.4"
              height="2.2"
              rx="0.6"
              stroke={b.color}
              strokeWidth="0.8"
            />
            <circle cx={b.x} cy={b.cy} r={b.r} stroke={b.color} strokeWidth="1" />
          </g>
        );
      })}
    </svg>
  );
}
