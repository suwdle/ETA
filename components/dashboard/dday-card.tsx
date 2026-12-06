import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { ArrowUpRight } from "lucide-react";
import {
  calculateDDay,
  calculateServiceProgress,
  isValidDateString,
} from "@/lib/discharge";

const progressBarVariants = [
  { name: "Minji", color: "#0085fe", image: "/minji.svg", width: 905, height: 968 },
  { name: "Hanni", color: "#ff83b3", image: "/hanni.svg", width: 1343, height: 1030 },
  { name: "Dannielle", color: "#fafe51", image: "/dani.svg", width: 1094, height: 1000 },
  { name: "Haerin", color: "#20ff6d", image: "/haerin.svg", width: 971, height: 937 },
  { name: "Hyein", color: "#fe68fb", image: "/hyein.svg", width: 1155, height: 969 },
];

interface ProgressSparkleStyle {
  left: string;
  top: string;
  animationDelay: string;
  animationDuration: string;
}

interface DDayCardProps {
  serviceStartDate: string;
  dischargeDate: string;
  isReady: boolean;
}

export function DDayCard({ serviceStartDate, dischargeDate, isReady }: DDayCardProps) {
  const hasDischargeDate = isValidDateString(dischargeDate);
  const hasServiceStartDate = isValidDateString(serviceStartDate);
  const serviceProgress = calculateServiceProgress(serviceStartDate, dischargeDate);
  const [progressBarVariantIndex, setProgressBarVariantIndex] = useState(0);
  const [progressSparkles, setProgressSparkles] = useState<ProgressSparkleStyle[]>([]);
  const hasSelectedProgressBarVariant = useRef(false);

  useEffect(() => {
    if (serviceProgress === null || hasSelectedProgressBarVariant.current) return;

    hasSelectedProgressBarVariant.current = true;
    setProgressBarVariantIndex(Math.floor(Math.random() * progressBarVariants.length));
    setProgressSparkles(
      Array.from({ length: 8 }, () => ({
        left: `${Math.round(4 + Math.random() * 92)}%`,
        top: `${Math.round(12 + Math.random() * 76)}%`,
        animationDelay: `-${Math.round(Math.random() * 1200)}ms`,
        animationDuration: `${Math.round(550 + Math.random() * 800)}ms`,
      })),
    );
  }, [serviceProgress]);

  const progressBarVariant = progressBarVariants[progressBarVariantIndex];

  return (
    <section
      aria-labelledby="dday-title"
      aria-busy={!isReady}
      className="hud-panel relative isolate overflow-hidden px-6 py-7 sm:px-8 sm:py-9"
    >
      <span
        aria-hidden="true"
        className="pixel-sparkle pointer-events-none absolute right-8 top-16"
      />
      <div className="relative">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#445a5f]">
            Escape Countdown
          </p>
          <span className="rounded-sm bg-accent px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-accent-foreground">
            ETA / 01
          </span>
        </div>
        {isReady && hasDischargeDate ? (
          <>
            <h2 id="dday-title" className="mt-5 text-6xl font-black leading-none tracking-[-0.06em] tabular-nums sm:text-7xl">
              {getDDayLabel(calculateDDay(dischargeDate))}
            </h2>
            <p className="mt-4 text-sm font-medium text-[#445a5f]">
              {format(parseISO(dischargeDate), "yyyy년 M월 d일")}
            </p>
            {serviceProgress !== null ? (
              <div className="mt-5">
                <div className="mb-12 flex items-center justify-between gap-3 text-sm">
                  <span className="font">지금까지</span>
                  <span className="font-black tabular-nums">{serviceProgress.toFixed(1)}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="복무 진행률"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={serviceProgress}
                  className="relative h-6 overflow-visible border-2 border-[#1e2d30] bg-[#eef8fb]"
                >
                  <span aria-hidden="true" className="absolute inset-[2px] z-[1] block overflow-visible">
                    <span className="absolute inset-0 bg-[#eef8fb]" />
                    <span
                      className="absolute inset-y-0 left-0 z-10 transition-[width] duration-700 ease-out"
                      style={{
                        width: `${serviceProgress}%`,
                        backgroundColor: progressBarVariant.color,
                      }}
                    />
                    {serviceProgress > 0 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 z-[15] overflow-visible transition-[width] duration-700 ease-out"
                        style={{ width: `${serviceProgress}%` }}
                      >
                        {progressSparkles.map((sparkle, index) => (
                          <span
                            key={index}
                            className="dday-progress-sparkle"
                            style={sparkle}
                          />
                        ))}
                      </span>
                    )}
                    <span
                      className="pointer-events-none absolute bottom-[-8px] z-20 inline-flex transition-[left] duration-700 ease-out"
                      style={{
                        left: `${serviceProgress}%`,
                        transform:
                          serviceProgress === 0
                            ? "translateX(0)"
                            : serviceProgress === 100
                              ? "translateX(-100%)"
                              : "translateX(-50%)",
                      }}
                    >
                      <Image
                        alt=""
                        className="dday-progress-character h-14 w-auto max-w-none"
                        height={progressBarVariant.height}
                        src={progressBarVariant.image}
                        width={progressBarVariant.width}
                      />
                    </span>
                  </span>
                </div>
                <div className="mt-8">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#445a5f]">
                    Choose your character
                  </p>
                  <div
                    aria-label="프로그레스바 캐릭터 선택"
                    className="mt-2 grid grid-cols-5 gap-2"
                    role="group"
                  >
                    {progressBarVariants.map((variant, index) => {
                      const isSelected = progressBarVariantIndex === index;

                      return (
                        <button
                          key={variant.name}
                          aria-label={`${variant.name} 캐릭터 선택`}
                          aria-pressed={isSelected}
                          className="flex min-h-20 min-w-0 flex-col items-center justify-center gap-2 px-1 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          onClick={() => setProgressBarVariantIndex(index)}
                          type="button"
                        >
                          <span aria-hidden="true" className="flex h-4 items-center justify-center">
                            {isSelected && (
                              <svg
                                aria-hidden="true"
                                className="game-selection-arrow"
                                shapeRendering="crispEdges"
                                viewBox="0 0 18 12"
                              >
                                <path d="M0 0h18v3H0zm3 3h12v3H3zm3 3h6v3H6zm2 3h2v3H8z" fill="#142326" />
                                <path d="M2 0h14v3H2zm3 3h8v3H5zm3 3h2v3H8z" fill="#ff3048" />
                              </svg>
                            )}
                          </span>
                          <Image
                            alt=""
                            className="h-12 w-auto max-w-full object-contain"
                            height={variant.height}
                            src={variant.image}
                            width={variant.width}
                          />
                          <span className="text-[10px] font-bold leading-none">{variant.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#445a5f]">
                {hasServiceStartDate
                  ? "입대일은 전역일보다 이전이어야 합니다."
                  : "입대일을 설정하면 복무 진행률을 확인할 수 있습니다."}{" "}
                <Link href="/settings" className="font-semibold underline underline-offset-4">
                  날짜 설정
                </Link>
              </p>
            )}
          </>
        ) : (
          <div className="mt-5">
            <h2 id="dday-title" className="text-xl font-bold">
              {isReady ? "전역일을 입력해 주세요" : "불러오는 중"}
            </h2>
            {isReady && (
              <Link
                href="/settings"
                className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4"
              >
                전역일 설정
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function getDDayLabel(daysRemaining: number): string {
  if (daysRemaining === 0) return "D-DAY";
  return daysRemaining > 0 ? `D-${daysRemaining}` : `D+${Math.abs(daysRemaining)}`;
}