import { Search, Clock, Bell, Sparkles, Grid3x3, Users, ChevronDown, MoreVertical, Plus, PackageOpen } from "lucide-react";

const topTabs = [
  "MSF",
  "New Goal Plan",
  "Bulk Goals",
  "Review",
  "Performance Calibration",
  "Talent Review",
  "Talent Calibration",
  "Merit Planning Letters",
];

export function PageContent() {
  const activeTab = "Talent Calibration";

  return (
    <div className="flex-1 flex flex-col bg-white min-w-0">
      {/* Global Header */}
      <div className="h-14 bg-white border-b border-[#e9e9e9] flex items-center pr-8">
        <div className="px-6 py-4">
          <Grid3x3 className="w-6 h-6 text-[#0B0B0B]" />
        </div>
        <div className="flex items-center gap-4 flex-1">
          <div className="flex items-center gap-1">
            <span className="font-extrabold text-[#0183ff]">d</span>
            <span className="font-bold text-[#131313]">arwin</span>
            <span className="font-bold text-[#0183ff]">box</span>
          </div>
          <div className="w-[512px] bg-white rounded-3xl border border-[#a6a6a6] flex items-center gap-3 px-4 py-1.5">
            <span className="flex-1 text-[#a6a6a6] leading-5">Search</span>
            <Sparkles className="w-5 h-5 text-[#0183FF]" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="w-10 h-10 bg-white rounded flex items-center justify-center border border-transparent hover:border-[#e9e9e9]">
            <Clock className="w-5 h-5 text-[#4D4D4D]" />
          </button>
          <button className="w-10 h-10 bg-white rounded flex items-center justify-center relative hover:border hover:border-[#e9e9e9]">
            <Bell className="w-5 h-5 text-[#4D4D4D]" />
            <span className="absolute top-1 right-1.5 w-3.5 h-3.5 bg-[#ff2323] text-white rounded-full text-[10px] flex items-center justify-center border border-white">3</span>
          </button>
          <button className="w-10 h-10 bg-white rounded flex items-center justify-center hover:border hover:border-[#e9e9e9]">
            <Sparkles className="w-5 h-5 text-[#0183FF]" />
          </button>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0183ff] to-[#7E5AF3] flex items-center justify-center text-white">
            U
          </div>
        </div>
      </div>

      {/* Top dark tabs */}
      <div className="bg-[#202020] flex items-center px-4 h-12 gap-2 overflow-x-auto">
        {topTabs.map((t) => {
          const active = t === activeTab;
          return (
            <button
              key={t}
              className={`px-2 py-3 leading-[18px] whitespace-nowrap relative ${
                active ? "text-white" : "text-[#a6a6a6] hover:text-white"
              }`}
            >
              {t}
              {active && <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-white" />}
            </button>
          );
        })}
      </div>

      {/* Page header / breadcrumb / sub tabs / actions */}
      <div className="h-12 bg-white border-b border-[#e9e9e9] flex items-center pl-8 pr-8">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-[#4d4d4d] leading-[18px]">Talent Calibration</span>
          <span className="text-[#a6a6a6]">/</span>
          <span className="text-[#131313] font-extrabold leading-5">FY26 Talent Review</span>
        </div>

        <div className="flex items-center gap-2">
          <SubTab icon={<Users className="w-4 h-4" />} label="Employees" count="99+" />
          <SubTab icon={<PackageOpen className="w-4 h-4" />} label="Lobbies" count="99+" active />
        </div>

        <div className="flex items-center gap-2 pl-6">
          <button className="h-8 px-3 rounded border border-[#a6a6a6] flex items-center gap-3 leading-4 text-[#202020]">
            Export <ChevronDown className="w-3 h-3" />
          </button>
          <button className="h-8 px-3 rounded bg-[#202020] text-white flex items-center gap-3 leading-4">
            + Add <ChevronDown className="w-3 h-3" />
          </button>
          <button className="w-8 h-8 bg-white rounded flex items-center justify-center border border-[#e9e9e9]">
            <MoreVertical className="w-4 h-4 text-[#4D4D4D]" />
          </button>
        </div>
      </div>

      {/* Empty state */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6">
        <EmptyIllustration />
        <div className="text-center text-[#2a333e]">
          <p className="leading-5">No Lobbies created</p>
          <p className="text-xs text-[#2a333e]/80 mt-2 leading-4">
            You can create lobbies manually or automatically
          </p>
        </div>
        <div className="flex gap-2">
          <button className="h-8 px-4 rounded border border-[#a6a6a6] bg-white flex items-center gap-3 text-[#202020] leading-4">
            Create Manually <ChevronDown className="w-3 h-3" />
          </button>
          <button className="h-8 px-4 rounded bg-[#202020] text-white flex items-center gap-2 leading-4">
            <Sparkles className="w-4 h-4" />
            Create with AI
          </button>
        </div>
      </div>
    </div>
  );
}

function SubTab({ icon, label, count, active }: { icon: React.ReactNode; label: string; count: string; active?: boolean }) {
  return (
    <div className="flex flex-col items-center relative">
      <div className="px-2 py-3 flex items-center gap-1.5">
        <span className={`flex items-center gap-1 ${active ? "text-[#131313]" : "text-[#4d4d4d]"}`}>
          {icon}
          <span className="leading-[18px]">{label}</span>
        </span>
        <span
          className={`min-w-3.5 h-3.5 px-1 rounded-full flex items-center justify-center text-[10px] leading-[14px] ${
            active ? "bg-[#0183ff] text-white" : "bg-[#d2d2d2] text-[#4d4d4d]"
          }`}
        >
          {count}
        </span>
      </div>
      {active && <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-[#0183ff]" />}
    </div>
  );
}

function EmptyIllustration() {
  return (
    <svg width="150" height="150" viewBox="0 0 150 150" fill="none">
      <rect x="35" y="60" width="80" height="55" fill="#fff" stroke="#141414" strokeWidth="1.5" />
      <path d="M35 60 L75 40 L115 60 L75 80 Z" fill="#61ACFF" stroke="#141414" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M35 60 L75 80 L75 115 L35 95 Z" fill="#fff" stroke="#141414" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M115 60 L75 80 L75 115 L115 95 Z" fill="#fff" stroke="#141414" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="68" y="20" width="4" height="18" fill="#61ACFF" />
      <rect x="68" y="42" width="4" height="4" fill="#61ACFF" />
      <line x1="20" y1="120" x2="130" y2="120" stroke="#141414" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}
