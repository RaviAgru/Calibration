import { useEffect, useRef, useState } from "react";
import svgPaths from "../../imports/MainAgent/svg-2kw1lubzhh";
import { planResponse, type AgentBlock } from "./agent-engine";
import { AgentBlockView } from "./agent-blocks";
import { ThinkingCard } from "./thinking-card";

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; blocks: AgentBlock[] }
  | { id: number; role: "thinking"; agentName: string; steps: string[]; totalMs: number };

const initialMessages: Message[] = [
  {
    id: 1,
    role: "assistant",
    blocks: [
      { kind: "text", text: "Hello Lorenz\nI hope your day is off to a great start!  Since it's Thursday, remember - you're doing great so far" },
      { kind: "suggestions", chips: ["Create lobbies", "Show team summary", "Compare departments", "Draft an update"] },
    ],
  },
];

export function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    const userId = Date.now();
    const thinkingId = userId + 1;
    const turn = planResponse(text);
    setMessages((m) => [
      ...m,
      { id: userId, role: "user", text },
      { id: thinkingId, role: "thinking", agentName: turn.agentName, steps: turn.steps, totalMs: turn.thinkingMs },
    ]);
    setInput("");
    setBusy(true);

    setTimeout(() => {
      setMessages((m) => [...m, { id: Date.now(), role: "assistant", blocks: turn.blocks }]);
      setBusy(false);
    }, turn.thinkingMs + 250);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <div className="bg-[#202020] flex flex-col items-center relative h-full w-[430px]" data-name="Main Agent">
      {/* AI Header */}
      <div className="bg-[#303030] h-[56px] relative shrink-0 w-full">
        <div className="absolute h-[56px] pointer-events-none right-0 top-[-1px] w-[326px]">
          <div aria-hidden="true" className="absolute bg-gradient-to-r from-[rgba(0,8,25,0.5)] inset-0 to-[117.48%] to-[rgba(1,3,25,0.5)]" />
          <div className="absolute inset-0 rounded-[inherit] shadow-[inset_4px_0px_8.6px_0px_rgba(30,2,90,0.1),inset_-3px_7px_11px_0px_rgba(126,90,243,0.1)]" />
        </div>
        <div className="absolute bg-[#053d71] h-[56px] left-0 top-0 w-[430px]" />

        <div className="absolute flex items-center left-0 top-0">
          <button className="bg-[rgba(255,255,255,0.15)] cursor-pointer flex h-[56px] items-center justify-center shadow-[0px_-3px_32.4px_0px_rgba(0,0,0,0.25)] w-[52px]">
            <div className="rotate-180">
              <div className="inline-grid place-items-start relative">
                <div className="col-start-1 row-start-1 rounded-[3px] size-[38px]" />
                <div className="col-start-1 row-start-1 ml-[7px] mt-[7px] size-[24px] relative">
                  <svg className="absolute inset-0 block size-full" fill="none" viewBox="0 0 24.0001 24" preserveAspectRatio="none">
                    <g>
                      <path d={svgPaths.p19370b00} fill="white" />
                      <path d={svgPaths.p9884600} fill="white" />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          </button>
          <button className="flex h-[56px] items-center justify-center w-[52px]">
            <div className="relative size-[24px]">
              <div className="absolute left-[12px] top-[11.25px] -translate-x-1/2 -translate-y-1/2 size-[16.5px]">
                <svg className="absolute inset-0 block size-full" fill="none" viewBox="0 0 16.5 16.5" preserveAspectRatio="none">
                  <path d={svgPaths.p32343880} fill="white" />
                </svg>
              </div>
            </div>
          </button>
        </div>

        <div className="absolute h-[56px] left-[326px] top-0 w-[104px]">
          <button className="absolute flex items-center justify-center left-[-28px] size-[36px] top-[10px]">
            <div className="relative size-[24px]">
              <div className="absolute inset-[12.5%]">
                <div className="absolute inset-[-2.78%]">
                  <svg className="block size-full" fill="none" viewBox="0 0 19 19" preserveAspectRatio="none">
                    <g>
                      <path d={svgPaths.p1febe300} stroke="white" strokeLinecap="round" strokeLinejoin="round" />
                      <path d={svgPaths.p36b14000} stroke="white" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          </button>
          <button className="absolute flex items-center justify-center left-[16px] size-[36px] top-[10px]">
            <div className="relative size-[24px]">
              <div className="absolute inset-[16.67%_16.66%_12.5%_12.5%]">
                <div className="absolute inset-[-2.94%]">
                  <svg className="block size-full" fill="none" viewBox="0 0 18.0004 18" preserveAspectRatio="none">
                    <g>
                      <path d={svgPaths.p1f441300} stroke="white" strokeLinecap="round" strokeLinejoin="round" />
                      <path d={svgPaths.p17ec0200} stroke="white" strokeLinecap="round" />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          </button>
          <button className="absolute flex items-center justify-center left-[60px] size-[36px] top-[10px]">
            <div className="relative size-[24px]">
              <div className="absolute inset-1/4">
                <div className="absolute inset-[-4.17%]">
                  <svg className="block size-full" fill="none" viewBox="0 0 13 13" preserveAspectRatio="none">
                    <path d={svgPaths.pf8a3400} stroke="white" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Conversation Area */}
      <div ref={scrollRef} className="bg-[#202020] flex-1 max-w-[430px] overflow-x-clip overflow-y-auto relative w-full">
        <div className="absolute h-[274px] left-[68px] top-[511.5px] w-[292px] pointer-events-none">
          <div className="absolute inset-[-36.5%_-34.25%]">
            <svg className="block size-full" fill="none" viewBox="0 0 492 474" preserveAspectRatio="none">
              <g filter="url(#chat_glow_filter)" opacity="0.2">
                <ellipse cx="246" cy="237" fill="#3A7DFF" rx="146" ry="137" />
              </g>
              <defs>
                <filter colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse" height="474" id="chat_glow_filter" width="492" x="0" y="0">
                  <feFlood floodOpacity="0" result="BackgroundImageFix" />
                  <feBlend in="SourceGraphic" in2="BackgroundImageFix" mode="normal" result="shape" />
                  <feGaussianBlur result="effect1_foregroundBlur" stdDeviation="50" />
                </filter>
              </defs>
            </svg>
          </div>
        </div>

        <div className="relative px-4 py-4 flex flex-col gap-4">
          {messages.map((m) => {
            if (m.role === "user") {
              return (
                <div key={m.id} className="self-end max-w-[85%] bg-[#0183ff] text-white rounded-lg rounded-br-none px-3 py-2" style={{ fontSize: 14, lineHeight: "20px" }}>
                  {m.text}
                </div>
              );
            }
            if (m.role === "thinking") {
              return <ThinkingCard key={m.id} agentName={m.agentName} steps={m.steps} totalMs={m.totalMs} />;
            }
            return (
              <div key={m.id} className="flex flex-col gap-2.5">
                {m.blocks.map((b, i) => (
                  <AgentBlockView key={i} block={b} onSuggestion={send} onConfirm={send} />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Input */}
      <div className="flex flex-col items-center justify-center px-[16px] py-[12px] w-[430px] shrink-0">
        <div
          className="bg-[#202020] relative rounded-[8px] w-full border border-[#0183ff] flex items-center pl-[10px] pr-[2px]"
          style={{ filter: "drop-shadow(0px 2px 6px rgba(31,104,247,0.25)) drop-shadow(0px -2px 6px rgba(31,104,247,0.25))" }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Ask me Anything!"
            disabled={busy}
            className="flex-1 bg-transparent outline-none resize-none text-white placeholder-[#9eacbd] py-[11px] pr-2 leading-[21px] disabled:opacity-60"
            style={{ fontSize: 14 }}
          />
          <button onClick={() => send(input)} disabled={busy || !input.trim()} className="h-[41px] w-[40px] flex items-center justify-center hover:bg-white/5 rounded disabled:opacity-40" aria-label="Send">
            <svg className="size-[21px]" fill="none" viewBox="0 0 21 21" preserveAspectRatio="none">
              <g>
                <path d={svgPaths.p210cfd80} fill="white" fillRule="evenodd" clipRule="evenodd" />
                <path d={svgPaths.p209d2f00} fill="white" fillRule="evenodd" clipRule="evenodd" />
                <path d={svgPaths.p965d700} fill="white" fillRule="evenodd" clipRule="evenodd" />
              </g>
            </svg>
          </button>
          <button className="size-[40px] flex items-center justify-center hover:bg-white/5 rounded" aria-label="Mic">
            <svg className="size-[40px]" fill="none" viewBox="0 0 40 40" preserveAspectRatio="none">
              <path d={svgPaths.p2d61cd00} fill="white" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

