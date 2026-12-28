import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, Sparkles } from "lucide-react";

type Props = {
  agentName: string;
  steps: string[];
  totalMs: number;
  onDone?: () => void;
};

export function ThinkingCard({ agentName, steps, totalMs, onDone }: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const startedAt = useRef(performance.now());
  const doneCalled = useRef(false);

  const perStep = Math.max(400, Math.floor(totalMs / steps.length));

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    steps.forEach((_, i) => {
      timers.push(
        setTimeout(() => {
          setCurrentStep(i + 1);
          if (i === steps.length - 1) {
            setCompleted(true);
            setTimeout(() => setCollapsed(true), 900);
            if (!doneCalled.current) {
              doneCalled.current = true;
              onDone?.();
            }
          }
        }, (i + 1) * perStep)
      );
    });
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (completed) return;
    const id = setInterval(() => {
      setElapsed(Math.floor((performance.now() - startedAt.current) / 1000));
    }, 200);
    return () => clearInterval(id);
  }, [completed]);

  const totalSec = Math.max(1, Math.round(totalMs / 1000));

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="self-start group flex items-center gap-2 bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-2 hover:bg-[#222] transition-colors animate-[fadeIn_240ms_ease-out]"
      >
        <span className="relative inline-flex">
          <Sparkles className="w-4 h-4 text-[#A78BFA]" />
        </span>
        <span className="text-white" style={{ fontSize: 13, lineHeight: "18px" }}>
          {steps.length} Tasks Completed
        </span>
        <span className="text-[#7a7a7a]" style={{ fontSize: 12 }}>
          Took {totalSec} Sec
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[#7a7a7a] group-hover:text-white transition-colors" />
      </button>
    );
  }

  return (
    <div
      className="self-start max-w-[330px] bg-[#1a1a1a] border border-white/10 rounded-xl p-3 shadow-[0_0_0_1px_rgba(126,90,243,0.15),0_4px_24px_-8px_rgba(126,90,243,0.3)] animate-[fadeIn_240ms_ease-out] overflow-hidden"
      style={{ transition: "all 300ms ease" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className={`w-4 h-4 shrink-0 ${completed ? "text-[#7a7a7a]" : "text-[#A78BFA] animate-pulse"}`} />
          {completed ? (
            <span className="truncate text-white" style={{ fontSize: 13, lineHeight: "18px", fontWeight: 500 }}>
              {steps.length} Tasks Completed
            </span>
          ) : (
            <span
              className="truncate bg-gradient-to-r from-[#A78BFA] via-white to-[#4091ed] bg-clip-text text-transparent bg-[length:200%_100%] animate-[shimmer_2.4s_linear_infinite]"
              style={{ fontSize: 13, lineHeight: "18px", fontWeight: 500 }}
            >
              Super Agent is working...
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[#7a7a7a] tabular-nums" style={{ fontSize: 11 }}>
            {completed ? `Took ${totalSec} Sec` : `${elapsed}s`}
          </span>
          {completed && (
            <button
              onClick={() => setCollapsed(true)}
              className="text-[#7a7a7a] hover:text-white transition-colors"
              aria-label="Collapse"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Sub-agent name */}
      <div className="flex items-center gap-1 mb-2 text-white/90" style={{ fontSize: 12, lineHeight: "16px" }}>
        <Sparkles className={`w-3 h-3 ${completed ? "text-[#7a7a7a]" : "text-[#A78BFA]"}`} />
        <span>{agentName}</span>
      </div>

      {/* Steps */}
      <div className="flex flex-col gap-1.5">
        {steps.slice(0, currentStep).map((step, i) => {
          const isActive = i === currentStep - 1 && !completed;
          return (
            <div
              key={i}
              className="flex items-start gap-2 animate-[slideDown_280ms_ease-out]"
              style={{ fontSize: 12, lineHeight: "16px" }}
            >
              <span className="shrink-0 inline-flex items-center justify-center h-4 w-3">
                {isActive ? (
                  <span className="inline-flex items-center justify-center gap-[2px]">
                    <span className="w-[3px] h-[3px] rounded-full bg-[#A78BFA] animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-[3px] h-[3px] rounded-full bg-[#A78BFA] animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-[3px] h-[3px] rounded-full bg-[#A78BFA] animate-bounce" style={{ animationDelay: "300ms" }} />
                  </span>
                ) : (
                  <Check className="w-3 h-3 text-[#22C55E] animate-[popIn_260ms_ease-out]" />
                )}
              </span>
              <span className={isActive ? "text-white/90" : "text-[#9a9a9a]"}>{step}</span>
            </div>
          );
        })}
      </div>

      {/* Keyframes */}
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-4px); max-height: 0; } to { opacity: 1; transform: translateY(0); max-height: 40px; } }
        @keyframes popIn { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); } }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
      `}</style>
    </div>
  );
}
