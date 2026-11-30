import { memo, useState } from "react";
import type { WeddingConfig, AccountInfo } from "../config/wedding";
import { Section } from "../components/Section";
import { SectionTitle } from "../components/SectionTitle";
import { Button } from "../components/Button";
import { IS_XMAS } from "../utils/season";
import { XmasDeco } from "../components/XmasDeco";
// import { asset } from "../utils/asset"; // 카카오페이 버튼 복구 시 함께 해제

type Props = {
  data: WeddingConfig;
  onCopy: (text: string) => void; // Invitation의 copyText 사용(Toast 1곳 유지)
};

function AccountList({
  accounts,
  onCopy,
}: {
  accounts: AccountInfo[];
  onCopy: (text: string) => void;
}) {
  return (
    <div className="space-y-3">
      {accounts.map((a, idx) => {
        const copyText = `${a.bank} ${a.number} (${a.holder})`;

        return (
          <div key={idx} className="rounded-2xl border border-neutral-200 p-4">
            <div className="flex items-center gap-2">
              {a.relation ? (
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-500">
                  {a.relation}
                </span>
              ) : null}
              <span className="text-sm font-medium">{a.holder}</span>
            </div>

            <div className="mt-1 text-sm text-neutral-700">
              {a.bank} {a.number}
            </div>

            {a.memo ? (
              <div className="mt-1 text-xs text-neutral-500">{a.memo}</div>
            ) : null}

            <div className="mt-3 space-y-2">
              <Button
                variant="primary"
                type="button"
                className="w-full"
                onClick={() => onCopy(copyText)}
              >
                복사
              </Button>

              {/* 카카오페이 버튼 — 나중에 다시 사용 예정 (주석 해제 시 상단 asset import도 함께 복구)
              {a.kakaoPayUrl ? (
                <Button
                  variant="secondary"
                  type="button"
                  className="w-full h-10 !bg-[#FEE800] !border !border-neutral-200 flex items-center justify-center"
                  onClick={async () => {
                    await onCopy(copyText);
                    window.open(a.kakaoPayUrl, "_blank", "noreferrer");
                  }}
                >
                  <img
                    src={asset("images/kakao_pay.webp")}
                    alt="카카오페이"
                    className="h-6 w-auto"
                  />
                </Button>
              ) : null}
              */}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function GiftAccountsSectionBase({ data, onCopy }: Props) {
  const [open, setOpen] = useState<null | "groom" | "bride">(null);

  return (
    <Section id="gift" className="relative overflow-hidden px-5 py-12 border-t border-neutral-100">
      <div className="relative mx-auto max-w-md">
        {/* 12월 시즌: 지팡이 사탕이 흔들리면서 제목 뒤를 왕복한다.
            오른쪽 끝에 걸고 왼쪽으로 왕복하므로 patrol 이 음수다. */}
        <div className="relative">
          {IS_XMAS && (
            <XmasDeco
              src="stick_candy.webp"
              className="absolute right-0 top-1/2 z-0 -translate-y-1/2"
              imgClassName="h-16 w-auto"
              motion="swing"
              tilt={14}
              swing={9}
              duration="2.2s"
              patrol={-220}
              patrolDuration="9s"
            />
          )}
          <div className="relative z-10">
            <SectionTitle english="ACCOUNT" korean="마음 전하는 곳" />
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-neutral-500 leading-relaxed">
          참석이 어려우신 분들을 위해 계좌 정보를 안내드립니다.
          <br />
          축하의 마음만으로도 충분히 감사드립니다.
        </p>

        {/* 화환 거절 안내. 12월 시즌에는 배경만 연한 초록으로 바꾼다(아이콘 없음). */}
        <div
          className={[
            "mt-4 rounded-2xl border px-4 py-3",
            IS_XMAS
              ? "border-wedding-green-200 bg-wedding-green-50"
              : "border-neutral-200 bg-neutral-50",
          ].join(" ")}
        >
          <p className="text-center text-xs text-neutral-600 leading-relaxed">
            예식장 로비가 협소하여
            <br />
            축하 화환은 정중히 사양하오니
            <br />
            따뜻한 마음만 받겠습니다.
          </p>
        </div>

        <div className="mt-6 space-y-3">
          {/* 신랑 */}
          <div className="rounded-2xl border border-neutral-200 overflow-hidden">
            <button
              type="button"
              className="w-full px-4 py-4 flex items-center justify-between bg-white"
              onClick={() => setOpen(open === "groom" ? null : "groom")}
              aria-expanded={open === "groom"}
            >
              <span className="text-sm font-medium text-neutral-900">신랑측 계좌</span>
              <span className="text-sm text-neutral-400">{open === "groom" ? "−" : "+"}</span>
            </button>
            {open === "groom" ? (
              <div className="px-4 pb-4">
                <AccountList accounts={data.groomAccounts} onCopy={onCopy} />
              </div>
            ) : null}
          </div>

          {/* 신부 */}
          <div className="rounded-2xl border border-neutral-200 overflow-hidden">
            <button
              type="button"
              className="w-full px-4 py-4 flex items-center justify-between bg-white"
              onClick={() => setOpen(open === "bride" ? null : "bride")}
              aria-expanded={open === "bride"}
            >
              <span className="text-sm font-medium text-neutral-900">신부측 계좌</span>
              <span className="text-sm text-neutral-400">{open === "bride" ? "−" : "+"}</span>
            </button>
            {open === "bride" ? (
              <div className="px-4 pb-4">
                <AccountList accounts={data.brideAccounts} onCopy={onCopy} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Section>
  );
}

export const GiftAccountsSection = memo(GiftAccountsSectionBase);
