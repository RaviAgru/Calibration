import { ArrowDownRight, ArrowUpRight, Check, Minus, Users } from "lucide-react";
import type { AgentBlock } from "./agent-engine";

export function AgentBlockView({
  block,
  onSuggestion,
  onConfirm,
}: {
  block: AgentBlock;
  onSuggestion: (chip: string) => void;
  onConfirm: (label: string) => void;
}) {
  switch (block.kind) {
    case "text":
      return (
        <div className="text-[#e2e2e2] whitespace-pre-wrap [word-break:break-word]" style={{ fontSize: 14, lineHeight: "20px" }}>
          {block.text}
        </div>
      );

    case "stats":
      return (
        <Card title={block.title}>
          <div className="grid grid-cols-2 gap-2">
            {block.items.map((it) => {
              const Icon = it.tone === "up" ? ArrowUpRight : it.tone === "down" ? ArrowDownRight : Minus;
              const tone = it.tone === "up" ? "text-emerald-400" : it.tone === "down" ? "text-rose-400" : "text-[#a6a6a6]";
              return (
                <div key={it.label} className="bg-[#262626] rounded-md px-3 py-2">
                  <div className="text-[#a6a6a6] text-xs leading-4">{it.label}</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-white" style={{ fontSize: 18, lineHeight: "22px" }}>{it.value}</span>
                    <Icon className={`w-3.5 h-3.5 ${tone}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      );

    case "list":
      return (
        <Card title={block.title}>
          <div className="flex flex-col">
            {block.items.map((it, i) => (
              <div key={i} className={`flex items-start justify-between gap-3 py-2 ${i !== 0 ? "border-t border-white/5" : ""}`}>
                <div className="min-w-0">
                  <div className="text-white truncate" style={{ fontSize: 13, lineHeight: "18px" }}>{it.title}</div>
                  {it.subtitle && <div className="text-[#a6a6a6] truncate" style={{ fontSize: 12, lineHeight: "16px" }}>{it.subtitle}</div>}
                </div>
                {it.meta && <div className="text-[#a6a6a6] shrink-0" style={{ fontSize: 11, lineHeight: "16px" }}>{it.meta}</div>}
              </div>
            ))}
          </div>
        </Card>
      );

    case "lobbies":
      return (
        <Card title={block.title}>
          <div className="grid grid-cols-2 gap-2">
            {block.lobbies.map((l) => (
              <div key={l.name} className="bg-[#262626] rounded-md p-2.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: l.color }} />
                  <span className="text-white truncate" style={{ fontSize: 13, lineHeight: "18px" }}>{l.name}</span>
                </div>
                <div className="flex items-center gap-1 mt-1.5 text-[#a6a6a6]">
                  <Users className="w-3 h-3" />
                  <span style={{ fontSize: 11, lineHeight: "14px" }}>{l.count}</span>
                  <span className="opacity-50">·</span>
                  <span className="truncate" style={{ fontSize: 11, lineHeight: "14px" }}>{l.manager}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      );

    case "confirm":
      return (
        <Card title={block.title}>
          <div className="text-[#a6a6a6]" style={{ fontSize: 13, lineHeight: "18px" }}>{block.description}</div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => onConfirm(block.confirmLabel)}
              className="bg-[#0183ff] hover:bg-[#0a73e0] text-white rounded-md px-3 py-1.5 flex items-center gap-1.5"
              style={{ fontSize: 13, lineHeight: "18px" }}
            >
              <Check className="w-3.5 h-3.5" />
              {block.confirmLabel}
            </button>
            <button
              onClick={() => onConfirm(block.cancelLabel)}
              className="bg-white/10 hover:bg-white/15 text-white rounded-md px-3 py-1.5"
              style={{ fontSize: 13, lineHeight: "18px" }}
            >
              {block.cancelLabel}
            </button>
          </div>
        </Card>
      );

    case "suggestions":
      return (
        <div className="flex flex-wrap gap-1.5">
          {block.chips.map((c) => (
            <button
              key={c}
              onClick={() => onSuggestion(c)}
              className="bg-white/5 hover:bg-white/10 border border-white/10 text-[#e2e2e2] rounded-full px-3 py-1"
              style={{ fontSize: 12, lineHeight: "16px" }}
            >
              {c}
            </button>
          ))}
        </div>
      );

    case "chart": {
      const max = Math.max(...block.bars.map((b) => b.value), 100);
      return (
        <Card title={block.title}>
          <div className="flex items-end gap-2 h-28 pt-2">
            {block.bars.map((b) => (
              <div key={b.label} className="flex-1 flex flex-col items-center justify-end gap-1">
                <span className="text-[#a6a6a6]" style={{ fontSize: 10 }}>{b.value}%</span>
                <div
                  className="w-full rounded-t-sm bg-gradient-to-t from-[#3A7DFF] to-[#7E5AF3]"
                  style={{ height: `${(b.value / max) * 100}%` }}
                />
                <span className="text-[#a6a6a6]" style={{ fontSize: 11 }}>{b.label}</span>
              </div>
            ))}
          </div>
        </Card>
      );
    }
  }
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-[#2c2c2c] border border-white/10 rounded-lg p-3">
      <div className="text-white mb-2" style={{ fontSize: 13, lineHeight: "18px", fontWeight: 500 }}>{title}</div>
      {children}
    </div>
  );
}
