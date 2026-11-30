import { memo, useEffect, useState } from "react";
import type { WeddingConfig } from "../config/wedding";
import { Section } from "../components/Section";
import { SectionTitle } from "../components/SectionTitle";
import { asset } from "../utils/asset";
import { useInView } from "../utils/useInView";
import { PhotoGuard } from "../components/PhotoGuard";
import { IS_XMAS } from "../utils/season";
import { XmasDeco } from "../components/XmasDeco";

type Props = { data: WeddingConfig };

function StoryPhoto({
  title,
  src,
  fit = "cover",
  padding = "p-0",
  bg = "bg-white",
  rounded = "rounded-2xl",
  objectPosition = "object-center",
  focusX,
  focusY,
}: {
  title: string;
  src: string;
  fit?: "cover" | "contain";
  padding?: string;
  bg?: string;
  rounded?: string;
  objectPosition?: string;
  focusX?: string;
  focusY?: string;
}) {

  const fitClass = fit === "contain" ? "object-contain" : "object-cover";

  // ✅ focusX/focusY가 있으면 % 단위로 미세 조절한다(인라인 스타일이 클래스보다 우선).
  //    Tailwind의 object-top/center/bottom은 0/50/100%뿐이라 중간값을 못 준다.
  const focusStyle =
    focusX || focusY
      ? { objectPosition: `${focusX ?? "50%"} ${focusY ?? "50%"}` }
      : undefined;

  return (
    <div className={`h-full overflow-hidden ${rounded} border border-neutral-200 ${bg} shadow-sm`}>
      {/* ✅ padding은 이미지 영역에만 적용 */}
      <div className={`relative h-full w-full ${padding}`}>
        <img
          src={asset(src)}
          alt={title}
          className={`h-full w-full ${fitClass} ${objectPosition}`}
          style={focusStyle}
          loading="lazy"
          draggable={false}
        />
        <PhotoGuard />
      </div>
    </div>
  );
}

// ✅ border 제거 + 높이 맞추기 위해 h-full 사용
function StoryContent({
  date,
  title,
  description,
  align,
}: {
  date: string;
  title: string;
  description: string;
  align: "left" | "right";
}) {
  return (
    <div className="h-full rounded-2xl bg-transparent p-1">
      <div
        className={`h-full rounded-2xl bg-transparent ${
          align === "right" ? "text-right" : "text-left"
        }`}
      >
        <div className="text-[11px] md:text-xs font-medium text-neutral-500">
          {date}
        </div>
        <div className="mt-1 text-sm md:text-base font-semibold text-neutral-900">
          {title}
        </div>
        <div className="mt-2 text-xs md:text-sm leading-6 text-neutral-700 whitespace-pre-line">
          {description}
        </div>

        <div className="mt-4 h-px w-full bg-neutral-100" />
        <div
          className={`mt-3 h-px w-10 bg-wedding-green-200 ${
            align === "right" ? "ml-auto" : ""
          }`}
        />
      </div>
    </div>
  );
}

function StorySectionBase({ data }: Props) {
  // ✅ 훅은 조건 없이 항상 호출한다(early return을 아래로 내림)
  const { ref, inView } = useInView<HTMLDivElement>(0.22);

  // ✅ 섹션 진입 시 위에서부터 순차 등장, 벗어나면 리셋
  const [visibleCount, setVisibleCount] = useState(0);

  const storyCount = data.story?.length ?? 0;

  useEffect(() => {
    if (!inView || storyCount === 0) {
      setVisibleCount(0);
      return;
    }

    setVisibleCount(0);
    const stepMs = 400; // 연혁 간 시간 간격
    let i = 0;

    const t = window.setInterval(() => {
      i += 1;
      setVisibleCount(i);
      if (i >= storyCount) window.clearInterval(t);
    }, stepMs);

    return () => window.clearInterval(t);
  }, [inView, storyCount]);

  if (storyCount === 0) return null;

  const rowHeight = "h-[140px] md:h-[190px]"; // ✅ 이미지/설명 높이 동일(보이지 않게 맞춤)
  const centerCols = "grid-cols-[1fr_18px_1fr] md:grid-cols-[1fr_64px_1fr]";
  const itemGap = "space-y-16 md:space-y-20"; // ✅ 연혁 간격 더 띄움

  return (
    <Section id="story" className="px-5 py-12 border-t border-neutral-100 bg-white">
      <div ref={ref} className="mx-auto max-w-5xl">
        {/* 12월 시즌: 제목 위 눈결정. 축이 가운데라 제자리에서 천천히 돈다. */}
        {IS_XMAS && (
          <XmasDeco
            src="snow_reef.webp"
            className="mb-5 flex justify-center"
            imgClassName="h-14 w-auto"
            motion="spin"
            duration="26s"
          />
        )}

        <SectionTitle english="OUR STORY" korean="우리의 이야기" />

        {/* 타임라인 */}
        <div className="relative mt-10">
          {/* 중앙 라인 */}
          <div className="pointer-events-none absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-neutral-200" />

          <div className={itemGap}>
            {data.story.map((item, idx) => {
              const photoOnLeft = idx % 2 === 0;
              const isVisible = idx < visibleCount;

              return (
                <div key={`${item.date}-${idx}`} className="relative">
                  {/* ✅ 중앙 강조점 더 크게 */}
                  <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
                    <div className="h-4 w-4 md:h-5 md:w-5 rounded-full bg-white border border-neutral-300 shadow-sm" />
                  </div>

                  {/* ✅ 모바일/PC 모두 3컬럼 유지 */}
                  <div
                    className={[
                      "grid",
                      centerCols,
                      "gap-3 md:gap-6 items-stretch",
                      "transition-all duration-700 ease-out",
                      isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4",
                    ].join(" ")}
                  >
                    {/* LEFT */}
                    <div className={`${rowHeight}`}>
                      {photoOnLeft ? (
                        <div className="h-full w-full">
                          {/* ✅ item.image가 있으면 사용하고, 없으면 기본값인 piano.webp 사용 */}
                          <StoryPhoto
                            title={item.title}
                            src={item.image || "images/wedding.webp"}
                            fit={item.photo?.fit}
                            padding={item.photo?.padding}
                            bg={item.photo?.bg}
                            rounded={item.photo?.rounded}
                            objectPosition={item.photo?.objectPosition}
                            focusX={item.photo?.focusX}
                            focusY={item.photo?.focusY}
                          />
                        </div>
                      ) : (
                        <div className="h-full w-full flex">
                          <StoryContent
                            date={item.date}
                            title={item.title}
                            description={item.description}
                            align="right"
                          />
                        </div>
                      )}
                    </div>

                    {/* CENTER spacer */}
                    <div />

                    {/* RIGHT */}
                    <div className={`${rowHeight}`}>
                      {photoOnLeft ? (
                        <div className="h-full w-full flex">
                          <StoryContent
                            date={item.date}
                            title={item.title}
                            description={item.description}
                            align="left"
                          />
                        </div>
                      ) : (
                        <div className="h-full w-full">
                          <StoryPhoto
                            title={item.title}
                            src={item.image || "images/wedding.webp"}
                            fit={item.photo?.fit}
                            padding={item.photo?.padding}
                            bg={item.photo?.bg}
                            rounded={item.photo?.rounded}
                            objectPosition={item.photo?.objectPosition}
                            focusX={item.photo?.focusX}
                            focusY={item.photo?.focusY}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Section>
  );
}

// data(WEDDING)는 모듈 상수이므로, 부모(Invitation)의 토스트·모달 상태 변경으로
// 이 섹션까지 다시 렌더되는 것을 막는다.
export const StorySection = memo(StorySectionBase);
