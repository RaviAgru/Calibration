import svgPaths from "./svg-2kw1lubzhh";

function Group1() {
  return (
    <div className="col-1 ml-[7px] mt-[7px] relative row-1 size-[24px]">
      <svg className="absolute block inset-0 size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 24.0001 24">
        <g id="Group 1937253677">
          <path d={svgPaths.p19370b00} fill="var(--fill-0, white)" id="Star 2" />
          <path d={svgPaths.p9884600} fill="var(--fill-0, white)" id="Star 1" />
        </g>
      </svg>
    </div>
  );
}

function Group2() {
  return (
    <div className="grid-cols-[max-content] grid-rows-[max-content] inline-grid place-items-start relative">
      <div className="col-1 ml-0 mt-0 relative rounded-[3px] row-1 size-[38px]" />
      <Group1 />
    </div>
  );
}

function BellNotificationAlertBellRingNotificationAlarm() {
  return (
    <div className="-translate-x-1/2 -translate-y-1/2 absolute left-[12px] size-[16.5px] top-[11.25px]" data-name="bell-notification--alert-bell-ring-notification-alarm">
      <svg className="absolute block inset-0 size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 16.5 16.5">
        <g id="bell-notification--alert-bell-ring-notification-alarm">
          <path d={svgPaths.p32343880} fill="var(--fill-0, white)" id="Vector" />
        </g>
      </svg>
    </div>
  );
}

function Bell() {
  return (
    <div className="relative shrink-0 size-[24px]" data-name="Bell">
      <BellNotificationAlertBellRingNotificationAlarm />
    </div>
  );
}

function Frame() {
  return (
    <div className="absolute content-stretch flex items-center left-0 top-0">
      <button className="bg-[rgba(255,255,255,0.15)] content-stretch cursor-pointer flex h-[56px] items-center justify-center relative shadow-[0px_-3px_32.4px_0px_rgba(0,0,0,0.25)] shrink-0 w-[52px]" data-name="Sparkle">
        <div className="flex items-center justify-center leading-[0] relative shrink-0">
          <div className="flex-none rotate-180">
            <Group2 />
          </div>
        </div>
      </button>
      <div className="content-stretch flex h-[56px] items-center justify-center relative shrink-0 w-[52px]" data-name="History">
        <Bell />
      </div>
    </div>
  );
}

function Group() {
  return (
    <div className="absolute inset-[16.67%_16.66%_12.5%_12.5%]">
      <div className="absolute inset-[-2.94%]">
        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 18.0004 18">
          <g id="Group 1261153179">
            <path d={svgPaths.p1f441300} id="Icon" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
            <path d={svgPaths.p17ec0200} id="Ellipse 2189" stroke="var(--stroke-0, white)" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  );
}

function Group3() {
  return (
    <div className="absolute inset-[12.5%]">
      <div className="absolute inset-[-2.78%]">
        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 19 19">
          <g id="Group 1937253769">
            <g id="Group 1261153145">
              <path d={svgPaths.p1febe300} id="Icon" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <path d={svgPaths.p36b14000} id="Icon_2" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      </div>
    </div>
  );
}

function ChatWithAgents() {
  return (
    <div className="relative shrink-0 size-[24px]" data-name="Chat with Agents">
      <Group3 />
    </div>
  );
}

function Frame1() {
  return (
    <div className="absolute h-[56px] left-[326px] top-0 w-[104px]">
      <div className="absolute content-stretch flex items-center justify-center left-[16px] size-[36px] top-[10px]" data-name="External">
        <div className="relative shrink-0 size-[24px]" data-name="External Link">
          <Group />
        </div>
      </div>
      <div className="absolute content-stretch flex items-center justify-center left-[60px] size-[36px] top-[10px]" data-name="Cross">
        <div className="relative shrink-0 size-[24px]" data-name="Cross">
          <div className="absolute inset-1/4" data-name="Icon">
            <div className="absolute inset-[-4.17%]">
              <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 13 13">
                <path d={svgPaths.pf8a3400} id="Icon" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute content-stretch flex items-center justify-center left-[-28px] size-[36px] top-[10px]" data-name="Three dots">
        <ChatWithAgents />
      </div>
    </div>
  );
}

function AiHeader() {
  return (
    <div className="bg-[#303030] h-[56px] relative shrink-0 w-full" data-name="AI Header">
      <div className="absolute h-[56px] pointer-events-none right-0 top-[-1px] w-[326px]">
        <div aria-hidden="true" className="absolute bg-gradient-to-r from-[rgba(0,8,25,0.5)] inset-0 to-[117.48%] to-[rgba(1,3,25,0.5)]" />
        <div className="absolute inset-0 rounded-[inherit] shadow-[inset_4px_0px_8.6px_0px_rgba(30,2,90,0.1),inset_-3px_7px_11px_0px_rgba(126,90,243,0.1)]" />
      </div>
      <div className="absolute bg-[#053d71] h-[56px] left-0 top-0 w-[430px]" />
      <Frame />
      <Frame1 />
    </div>
  );
}

function ConversationArea() {
  return (
    <div className="bg-[#202020] h-[647px] max-h-[651px] max-w-[430px] overflow-x-clip overflow-y-auto relative shrink-0 w-full" data-name="Conversation Area">
      <div className="absolute h-[274px] left-[68px] top-[511.5px] w-[292px]" data-name="Blue">
        <div className="absolute inset-[-36.5%_-34.25%]">
          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 492 474">
            <g filter="url(#filter0_f_30_290)" id="Blue" opacity="0.2">
              <ellipse cx="246" cy="237" fill="var(--fill-0, #3A7DFF)" rx="146" ry="137" />
            </g>
            <defs>
              <filter colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse" height="474" id="filter0_f_30_290" width="492" x="0" y="0">
                <feFlood floodOpacity="0" result="BackgroundImageFix" />
                <feBlend in="SourceGraphic" in2="BackgroundImageFix" mode="normal" result="shape" />
                <feGaussianBlur result="effect1_foregroundBlur_30_290" stdDeviation="50" />
              </filter>
            </defs>
          </svg>
        </div>
      </div>
      <div className="[word-break:break-word] absolute font-['Darwin_Sans:Medium',sans-serif] leading-[0] left-[16px] not-italic text-[0px] text-white top-[16px] w-[396px] whitespace-pre-wrap">
        <p className="leading-[24px] mb-0 text-[16px]">Hello Lorenz</p>
        <p className="leading-[24px] text-[16px]">{`I hope your day is off to a great start!  Since it's Thursday, remember - you're doing great so far`}</p>
      </div>
    </div>
  );
}

function AddCircleButtonRemoveCrossAddButtonsPlusCircleMathematicsMath() {
  return (
    <div className="-translate-x-1/2 -translate-y-1/2 absolute left-1/2 size-[21px] top-1/2" data-name="add-circle--button-remove-cross-add-buttons-plus-circle-+-mathematics-math">
      <svg className="absolute block inset-0 size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 21 21">
        <g id="add-circle--button-remove-cross-add-buttons-plus-circle-+-mathematics-math">
          <path clipRule="evenodd" d={svgPaths.p210cfd80} fill="var(--fill-0, white)" fillRule="evenodd" id="Vector (Stroke)" />
          <path clipRule="evenodd" d={svgPaths.p209d2f00} fill="var(--fill-0, white)" fillRule="evenodd" id="Vector_2 (Stroke)" />
          <path clipRule="evenodd" d={svgPaths.p965d700} fill="var(--fill-0, white)" fillRule="evenodd" id="Vector_3 (Stroke)" />
        </g>
      </svg>
    </div>
  );
}

function AddCircle() {
  return (
    <div className="h-[41px] overflow-clip relative shrink-0 w-[40px]" data-name="Add-Circle">
      <div className="-translate-x-1/2 -translate-y-1/2 absolute left-1/2 size-[28px] top-[calc(50%+0.5px)]" data-name="Add-Circle">
        <AddCircleButtonRemoveCrossAddButtonsPlusCircleMathematicsMath />
      </div>
    </div>
  );
}

function Frame2() {
  return (
    <div className="relative shrink-0 size-[40px]">
      <svg className="absolute block inset-0 size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 40 40">
        <g id="Frame 1937253439">
          <path d={svgPaths.p2d61cd00} fill="var(--fill-0, white)" id="Vector" />
        </g>
      </svg>
    </div>
  );
}

function Frame3() {
  return (
    <div className="content-stretch flex items-center relative shrink-0">
      <AddCircle />
      <div className="content-stretch flex items-center relative shrink-0" data-name="Mic">
        <Frame2 />
      </div>
    </div>
  );
}

function UserInput() {
  return (
    <div className="bg-[#202020] drop-shadow-[0px_2px_6px_rgba(31,104,247,0.25),0px_-2px_6px_rgba(31,104,247,0.25)] relative rounded-[8px] shrink-0 w-full" data-name="User input">
      <div aria-hidden="true" className="absolute border border-[#0183ff] border-solid inset-0 pointer-events-none rounded-[8px]" />
      <div className="flex flex-row items-center justify-center size-full">
        <div className="content-center flex flex-wrap gap-y-[10px] items-center justify-between pl-[10px] relative size-full">
          <p className="[word-break:break-word] flex-[1_0_0] font-['Roboto:Regular',sans-serif] font-normal leading-[1.51] min-w-px relative text-[#9eacbd] text-[14px]" style={{ fontVariationSettings: "'wdth' 100" }}>
            Ask me Anything!
          </p>
          <div className="absolute h-[18px] left-[8px] top-[11px] w-px" data-name=".Cursor">
            <div className="-translate-x-1/2 absolute bottom-0 left-1/2 top-0 w-px" data-name="Label Copy 10">
              <svg className="absolute block inset-0 size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 1 18">
                <path d="M1 0V18H0V0H1Z" fill="var(--fill-0, white)" id="Label Copy 10" />
              </svg>
            </div>
          </div>
          <Frame3 />
        </div>
      </div>
    </div>
  );
}

function UserInputArea() {
  return (
    <div className="content-stretch flex flex-col items-center justify-center px-[16px] py-[12px] relative shrink-0 w-[430px]" data-name="User Input Area">
      <UserInput />
    </div>
  );
}

export default function MainAgent() {
  return (
    <div className="bg-[#202020] content-stretch flex flex-col items-center relative size-full" data-name="Main Agent">
      <AiHeader />
      <ConversationArea />
      <UserInputArea />
    </div>
  );
}