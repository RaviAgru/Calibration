export type AgentBlock =
  | { kind: "text"; text: string }
  | { kind: "stats"; title: string; items: { label: string; value: string; tone?: "up" | "down" | "neutral" }[] }
  | { kind: "list"; title: string; items: { title: string; subtitle?: string; meta?: string }[] }
  | { kind: "lobbies"; title: string; lobbies: { name: string; count: number; manager: string; color: string }[] }
  | { kind: "confirm"; title: string; description: string; confirmLabel: string; cancelLabel: string }
  | { kind: "suggestions"; chips: string[] }
  | { kind: "chart"; title: string; bars: { label: string; value: number }[] };

export type AgentTurn = {
  thinkingMs: number;
  agentName: string;
  steps: string[];
  blocks: AgentBlock[];
};

const greet = (): AgentTurn => ({
  thinkingMs: 1800,
  agentName: "AI Greeter",
  steps: ["Reading your context", "Picking a friendly opener"],
  blocks: [
    { kind: "text", text: "Hi! I can help you set up lobbies, summarize calibrations, or draft messages. What would you like to do?" },
    { kind: "suggestions", chips: ["Create lobbies", "Show team summary", "Draft a calibration update", "Compare departments"] },
  ],
});

const lobbies = (): AgentTurn => ({
  thinkingMs: 4800,
  agentName: "Lobby Architect",
  steps: [
    "Loading FY26 Talent Review roster",
    "Grouping employees by department",
    "Assigning moderators per lobby",
    "Validating lobby size thresholds",
  ],
  blocks: [
    { kind: "text", text: "I grouped your employees into 4 lobbies by department. Here's a preview:" },
    {
      kind: "lobbies",
      title: "Suggested Lobbies",
      lobbies: [
        { name: "Engineering", count: 14, manager: "Priya Sharma", color: "#3A7DFF" },
        { name: "Design", count: 8, manager: "Marcus Lee", color: "#7E5AF3" },
        { name: "Sales", count: 12, manager: "Ana Costa", color: "#22C55E" },
        { name: "Operations", count: 9, manager: "Yuki Tanaka", color: "#F59E0B" },
      ],
    },
    {
      kind: "confirm",
      title: "Publish these lobbies?",
      description: "Moderators will be notified and lobbies will go live immediately.",
      confirmLabel: "Publish all",
      cancelLabel: "Edit first",
    },
  ],
});

const summary = (): AgentTurn => ({
  thinkingMs: 3600,
  agentName: "AI Curator",
  steps: [
    "Analyzing the skills gaps",
    "Reading org and department goals for FY 27",
    "Searching content tagged to these skills",
  ],
  blocks: [
    { kind: "text", text: "Here's a snapshot of your FY26 Talent Review:" },
    {
      kind: "stats",
      title: "FY26 Talent Review",
      items: [
        { label: "Employees", value: "248", tone: "up" },
        { label: "Calibrated", value: "62%", tone: "up" },
        { label: "Pending", value: "94", tone: "down" },
        { label: "Lobbies", value: "0", tone: "neutral" },
      ],
    },
  ],
});

const compare = (): AgentTurn => ({
  thinkingMs: 4500,
  agentName: "Insights Agent",
  steps: [
    "Pulling calibration data by department",
    "Normalizing completion rates",
    "Ranking outliers",
    "Composing chart",
  ],
  blocks: [
    { kind: "text", text: "Calibration completion by department:" },
    {
      kind: "chart",
      title: "Completion %",
      bars: [
        { label: "Eng", value: 82 },
        { label: "Design", value: 71 },
        { label: "Sales", value: 54 },
        { label: "Ops", value: 39 },
        { label: "HR", value: 90 },
      ],
    },
    { kind: "suggestions", chips: ["Nudge Sales managers", "Export breakdown", "Open in dashboard"] },
  ],
});

const draft = (): AgentTurn => ({
  thinkingMs: 3300,
  agentName: "Comms Drafter",
  steps: [
    "Identifying recipients",
    "Pulling deadline context",
    "Composing draft",
  ],
  blocks: [
    { kind: "text", text: "Drafted a quick update you can send to managers:" },
    {
      kind: "list",
      title: "Calibration Update",
      items: [
        { title: "Subject", subtitle: "FY26 Talent Review — Action needed by Friday" },
        { title: "Audience", subtitle: "All people managers", meta: "62 recipients" },
        { title: "Body", subtitle: "Reminder to complete ratings before EOD Friday so we can finalize lobbies next week." },
      ],
    },
    {
      kind: "confirm",
      title: "Send this update?",
      description: "You can still edit before sending.",
      confirmLabel: "Send now",
      cancelLabel: "Edit draft",
    },
  ],
});

const employees = (): AgentTurn => ({
  thinkingMs: 3000,
  agentName: "People Search",
  steps: [
    "Scanning open calibrations",
    "Filtering by overdue status",
    "Ranking by priority",
  ],
  blocks: [
    { kind: "text", text: "Top employees pending calibration:" },
    {
      kind: "list",
      title: "Pending (5 of 94)",
      items: [
        { title: "Aarav Mehta", subtitle: "Engineering · Senior SWE", meta: "2d overdue" },
        { title: "Liam O'Brien", subtitle: "Design · Lead Designer", meta: "1d overdue" },
        { title: "Sara Khan", subtitle: "Sales · AE", meta: "Due today" },
        { title: "Noah Park", subtitle: "Operations · Analyst", meta: "Due today" },
        { title: "Ivy Chen", subtitle: "Sales · SDR", meta: "Due tomorrow" },
      ],
    },
  ],
});

const fallback = (text: string): AgentTurn => ({
  thinkingMs: 2400,
  agentName: "Router Agent",
  steps: ["Understanding your request", "Looking for the right tool"],
  blocks: [
    { kind: "text", text: `Got it — "${text}". Here's what I'd suggest as next steps:` },
    { kind: "suggestions", chips: ["Create lobbies", "Show team summary", "Draft an update", "Compare departments"] },
  ],
});

export function planResponse(userText: string): AgentTurn {
  const t = userText.toLowerCase();
  if (/\b(hi|hello|hey|yo)\b/.test(t)) return greet();
  if (/lobb/.test(t)) return lobbies();
  if (/(summary|overview|status|snapshot)/.test(t)) return summary();
  if (/(compare|chart|breakdown|department)/.test(t)) return compare();
  if (/(draft|email|message|update|send)/.test(t)) return draft();
  if (/(employee|pending|overdue|people)/.test(t)) return employees();
  return fallback(userText);
}
