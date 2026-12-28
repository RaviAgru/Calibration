/**
 * agentic-chat.js — Darwinbox Agentic Chat Side Panel
 * Self-contained vanilla JS module. No React, no Tailwind, no external deps.
 * Exposes: window.openAgentChat(text?), window.closeAgentChat(), window.toggleAgentChat(text?)
 */
(function () {
  'use strict';

  /* ─── state ──────────────────────────────────────────────────────────────── */
  let panelEl = null;
  let backdropEl = null;
  let conversationEl = null;
  let textareaEl = null;
  let sendBtnEl = null;
  let isOpen = false;
  let isBusy = false;
  let msgCounter = 0;
  let firstOpen = true;
  let thinkingTimerInterval = null;

  /* ─── CSS ────────────────────────────────────────────────────────────────── */
  function injectStyles() {
    if (document.getElementById('agent-chat-styles')) return;
    const style = document.createElement('style');
    style.id = 'agent-chat-styles';
    style.textContent = `
      /* Panel */
      #agent-chat-panel {
        position: fixed; right: 0; top: 0; height: 100vh; width: 430px;
        z-index: 1100; background: #202020; display: flex; flex-direction: column;
        transform: translateX(100%); transition: transform 300ms ease;
        font-family: 'DarwinSans', -apple-system, BlinkMacSystemFont, sans-serif;
        box-shadow: -4px 0 24px rgba(0,0,0,0.5);
      }
      #agent-chat-panel.open { transform: translateX(0); }

      /* Backdrop */
      #agent-chat-backdrop {
        position: fixed; inset: 0; background: rgba(0,0,0,0.45);
        z-index: 1099; display: none;
      }
      #agent-chat-backdrop.open { display: block; }

      /* Header */
      .ac-header {
        height: 56px; flex-shrink: 0; position: relative; overflow: hidden;
        display: flex; align-items: center;
      }
      .ac-header-bg-full {
        position: absolute; inset: 0; background: #053d71;
      }
      .ac-header-bg-right {
        position: absolute; top: 0; bottom: 0; left: 104px; right: 0;
        background: linear-gradient(90deg, rgba(0,8,25,0.5), rgba(1,3,25,0.5));
        box-shadow: inset 4px 0 8.6px rgba(30,2,90,0.1), inset -3px 7px 11px rgba(126,90,243,0.1);
      }
      .ac-header-content {
        position: relative; z-index: 1; width: 100%;
        display: flex; align-items: center; justify-content: space-between;
      }
      .ac-header-left { display: flex; align-items: center; }
      .ac-header-right { display: flex; align-items: center; gap: 2px; padding-right: 8px; }
      .ac-icon-btn {
        display: flex; align-items: center; justify-content: center;
        width: 40px; height: 40px; border: none; background: transparent;
        cursor: pointer; border-radius: 6px; transition: background 150ms;
        flex-shrink: 0;
      }
      .ac-icon-btn:hover { background: rgba(255,255,255,0.1); }
      .ac-icon-btn svg { display: block; }
      .ac-collapse-btn {
        width: 52px; height: 56px; background: rgba(255,255,255,0.15);
        box-shadow: 2px 0 8px rgba(0,0,0,0.2); border-radius: 0;
        border: none; cursor: pointer; display: flex; align-items: center;
        justify-content: center; flex-shrink: 0; transition: background 150ms;
      }
      .ac-collapse-btn:hover { background: rgba(255,255,255,0.22); }
      .ac-collapse-btn svg { transform: rotate(180deg); }
      .ac-history-btn {
        width: 52px; height: 56px; border: none; background: transparent;
        cursor: pointer; display: flex; align-items: center; justify-content: center;
        flex-shrink: 0; transition: background 150ms;
      }
      .ac-history-btn:hover { background: rgba(255,255,255,0.1); }

      /* Conversation */
      .ac-conversation {
        flex: 1; overflow-y: auto; padding: 16px;
        display: flex; flex-direction: column; gap: 16px;
        position: relative; scroll-behavior: smooth;
      }
      .ac-conversation::-webkit-scrollbar { width: 4px; }
      .ac-conversation::-webkit-scrollbar-track { background: transparent; }
      .ac-conversation::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }
      .ac-glow-blob {
        position: absolute; inset: 0; pointer-events: none;
        background: radial-gradient(ellipse at 50% 55%, rgba(58,125,255,0.12) 0%, transparent 65%);
      }

      /* Messages */
      .ac-user-msg {
        align-self: flex-end; max-width: 85%; background: #0183ff; color: white;
        border-radius: 8px 8px 0 8px; padding: 8px 12px; font-size: 14px;
        line-height: 20px; word-break: break-word;
      }
      .ac-assistant-container {
        display: flex; flex-direction: column; gap: 10px; align-self: flex-start;
        max-width: 100%;
      }

      /* Card */
      .ac-card {
        background: #2c2c2c; border: 1px solid rgba(255,255,255,0.1);
        border-radius: 8px; padding: 12px;
      }
      .ac-card-title {
        color: white; font-size: 13px; font-weight: 500; margin-bottom: 8px;
      }

      /* Text block */
      .ac-text-block {
        color: #e2e2e2; font-size: 14px; line-height: 20px; white-space: pre-wrap;
      }

      /* Suggestions */
      .ac-suggestions { display: flex; flex-wrap: wrap; gap: 6px; }
      .ac-chip {
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
        color: #e2e2e2; border-radius: 999px; padding: 4px 12px; font-size: 12px;
        cursor: pointer; transition: background 150ms; font-family: inherit;
      }
      .ac-chip:hover { background: rgba(255,255,255,0.1); }

      /* Stats */
      .ac-stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .ac-stat-tile {
        background: #262626; border-radius: 6px; padding: 8px 12px;
      }
      .ac-stat-label { color: #a6a6a6; font-size: 12px; margin-bottom: 2px; }
      .ac-stat-value-row { display: flex; align-items: center; gap: 4px; }
      .ac-stat-value { color: white; font-size: 18px; font-weight: 500; }
      .ac-trend-up { color: #34d399; font-size: 13px; }
      .ac-trend-down { color: #fb7185; font-size: 13px; }
      .ac-trend-flat { color: #a6a6a6; font-size: 13px; }

      /* List */
      .ac-list-items { display: flex; flex-direction: column; }
      .ac-list-item {
        display: flex; align-items: center; justify-content: space-between;
        padding: 7px 0; border-top: 1px solid rgba(255,255,255,0.05);
      }
      .ac-list-item:first-child { border-top: none; padding-top: 0; }
      .ac-list-item:last-child { padding-bottom: 0; }
      .ac-list-item-left { display: flex; flex-direction: column; gap: 2px; }
      .ac-list-item-title { color: white; font-size: 13px; }
      .ac-list-item-subtitle { color: #a6a6a6; font-size: 12px; }
      .ac-list-item-meta { color: #a6a6a6; font-size: 11px; text-align: right; }

      /* Lobbies */
      .ac-lobbies-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .ac-lobby-tile {
        background: #262626; border-radius: 6px; padding: 10px;
        display: flex; flex-direction: column; gap: 4px;
      }
      .ac-lobby-name-row { display: flex; align-items: center; gap: 6px; }
      .ac-lobby-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
      .ac-lobby-name { color: white; font-size: 13px; font-weight: 500; }
      .ac-lobby-meta { color: #a6a6a6; font-size: 11px; padding-left: 14px; }

      /* Confirm */
      .ac-confirm-desc { color: #a6a6a6; font-size: 13px; margin-bottom: 10px; line-height: 18px; }
      .ac-confirm-btns { display: flex; gap: 8px; }
      .ac-btn-confirm {
        background: #0183ff; color: white; border: none; border-radius: 6px;
        padding: 6px 12px; font-size: 13px; cursor: pointer; font-family: inherit;
        transition: opacity 150ms;
      }
      .ac-btn-confirm:hover { opacity: 0.85; }
      .ac-btn-cancel {
        background: rgba(255,255,255,0.1); color: white; border: none; border-radius: 6px;
        padding: 6px 12px; font-size: 13px; cursor: pointer; font-family: inherit;
        transition: background 150ms;
      }
      .ac-btn-cancel:hover { background: rgba(255,255,255,0.18); }

      /* Chart */
      .ac-chart-bars {
        display: flex; align-items: flex-end; gap: 8px; height: 100px;
        margin-bottom: 4px;
      }
      .ac-chart-col {
        flex: 1; display: flex; flex-direction: column; align-items: center;
        justify-content: flex-end; gap: 3px; height: 100%;
      }
      .ac-chart-value { color: white; font-size: 10px; }
      .ac-chart-bar {
        width: 100%; border-radius: 3px 3px 0 0;
        background: linear-gradient(to top, #3A7DFF, #7E5AF3);
        min-height: 4px;
      }
      .ac-chart-label { color: #a6a6a6; font-size: 10px; text-align: center; }

      /* Thinking card */
      .ac-thinking-card {
        background: #1a1a1a; border: 1px solid rgba(255,255,255,0.1);
        border-radius: 12px; padding: 12px; max-width: 330px;
        box-shadow: 0 0 0 1px rgba(126,90,243,0.15), 0 4px 24px -8px rgba(126,90,243,0.3);
      }
      .ac-thinking-header {
        display: flex; align-items: center; justify-content: space-between;
        margin-bottom: 8px;
      }
      .ac-thinking-header-left { display: flex; align-items: center; gap: 6px; }
      .ac-thinking-title {
        font-size: 13px; font-weight: 500;
        background: linear-gradient(90deg, #A78BFA, white, #4091ed);
        background-size: 200% auto; -webkit-background-clip: text;
        -webkit-text-fill-color: transparent; background-clip: text;
        animation: ac-shimmer 2.5s linear infinite;
      }
      .ac-thinking-timer { color: #a6a6a6; font-size: 12px; }
      .ac-thinking-agent-row {
        display: flex; align-items: center; gap: 5px; margin-bottom: 8px;
      }
      .ac-thinking-agent-name { color: rgba(255,255,255,0.9); font-size: 12px; }
      .ac-thinking-steps { display: flex; flex-direction: column; gap: 6px; }
      .ac-step {
        display: flex; align-items: center; gap: 7px; font-size: 12px;
        animation: ac-fadeIn 250ms ease forwards; opacity: 0;
      }
      .ac-step-done { color: #e2e2e2; }
      .ac-step-active { color: rgba(255,255,255,0.7); }
      .ac-step-check { color: #22C55E; font-size: 13px; }
      .ac-dots { display: flex; gap: 3px; align-items: center; }
      .ac-dot {
        width: 5px; height: 5px; border-radius: 50%; background: #A78BFA;
        animation: ac-bounce 1s infinite;
      }
      .ac-dot:nth-child(2) { animation-delay: 0.15s; }
      .ac-dot:nth-child(3) { animation-delay: 0.3s; }
      .ac-thinking-pill {
        display: flex; align-items: center; gap: 6px; cursor: pointer;
      }
      .ac-pill-text { color: #a6a6a6; font-size: 12px; }
      .ac-pill-chevron { color: #a6a6a6; font-size: 10px; transition: transform 200ms; }
      .ac-pill-chevron.open { transform: rotate(180deg); }
      .ac-thinking-collapsed { margin-top: 8px; }
      .ac-sparkle-pulse { animation: ac-pulse 2s cubic-bezier(0.4,0,0.6,1) infinite; }

      /* Input area */
      .ac-input-area { padding: 12px 16px; flex-shrink: 0; }
      .ac-input-container {
        background: #202020; border: 1px solid #0183ff; border-radius: 8px;
        display: flex; align-items: center; padding-left: 10px;
        filter: drop-shadow(0 2px 6px rgba(31,104,247,0.25)) drop-shadow(0 -2px 6px rgba(31,104,247,0.25));
      }
      .ac-textarea {
        flex: 1; background: transparent; border: none; outline: none;
        color: white; resize: none; font-size: 14px; padding: 11px 8px 11px 0;
        line-height: 21px; font-family: inherit; max-height: 105px; overflow-y: auto;
      }
      .ac-textarea::placeholder { color: #9eacbd; }
      .ac-textarea::-webkit-scrollbar { width: 3px; }
      .ac-textarea::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 2px; }
      .ac-send-btn {
        width: 40px; height: 41px; border: none; background: transparent;
        cursor: pointer; display: flex; align-items: center; justify-content: center;
        border-radius: 6px; flex-shrink: 0; transition: opacity 150ms;
      }
      .ac-send-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      .ac-send-btn:not(:disabled):hover { background: rgba(255,255,255,0.08); }
      .ac-mic-btn {
        width: 40px; height: 40px; border: none; background: transparent;
        cursor: pointer; display: flex; align-items: center; justify-content: center;
        border-radius: 6px; flex-shrink: 0; transition: background 150ms;
      }
      .ac-mic-btn:hover { background: rgba(255,255,255,0.08); }

      /* Keyframes */
      @keyframes ac-shimmer {
        0% { background-position: 200% center; }
        100% { background-position: -200% center; }
      }
      @keyframes ac-bounce {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-4px); }
      }
      @keyframes ac-fadeIn {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes ac-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.45; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ─── SVG icons ──────────────────────────────────────────────────────────── */
  const SVG = {
    sparkle: `<svg width="24" height="24" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
      <path d="M5.217 0s.534 2.58 1.623 3.701C7.929 4.823 10.435 5.373 10.435 5.373s-2.506.55-3.595 1.671C5.751 8.166 5.217 10.746 5.217 10.746S4.683 8.166 3.594 7.045C2.505 5.922 0 5.373 0 5.373S2.505 4.823 3.594 3.701C4.683 2.58 5.217 0 5.217 0Z"/>
      <path d="M14.261 3.94s.997 4.816 3.03 6.91C19.324 12.943 24 13.97 24 13.97s-4.676 1.027-6.709 3.12C15.258 19.184 14.261 24 14.261 24s-.997-4.816-3.03-6.91C9.198 14.997 4.522 13.97 4.522 13.97s4.676-1.027 6.709-3.12C13.264 8.756 14.261 3.94 14.261 3.94Z"/>
    </svg>`,

    sparkleSmall: (color) => `<svg width="12" height="12" viewBox="0 0 24 24" fill="${color || 'white'}" xmlns="http://www.w3.org/2000/svg">
      <path d="M5.217 0s.534 2.58 1.623 3.701C7.929 4.823 10.435 5.373 10.435 5.373s-2.506.55-3.595 1.671C5.751 8.166 5.217 10.746 5.217 10.746S4.683 8.166 3.594 7.045C2.505 5.922 0 5.373 0 5.373S2.505 4.823 3.594 3.701C4.683 2.58 5.217 0 5.217 0Z"/>
      <path d="M14.261 3.94s.997 4.816 3.03 6.91C19.324 12.943 24 13.97 24 13.97s-4.676 1.027-6.709 3.12C15.258 19.184 14.261 24 14.261 24s-.997-4.816-3.03-6.91C9.198 14.997 4.522 13.97 4.522 13.97s4.676-1.027 6.709-3.12C13.264 8.756 14.261 3.94 14.261 3.94Z"/>
    </svg>`,

    history: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="9"/>
      <polyline points="12 7 12 12 15 14"/>
    </svg>`,

    chatBubble: `<svg width="19" height="19" viewBox="0 0 19 19" fill="none" stroke="white" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M18.5 9C18.503 10.32 18.195 11.622 17.6 12.8C16.894 14.212 15.81 15.399 14.467 16.229C13.125 17.059 11.578 17.499 10 17.5C8.68 17.503 7.378 17.195 6.2 16.6L0.5 18.5L2.4 12.8C1.805 11.622 1.497 10.32 1.5 9C1.501 7.422 1.941 5.875 2.771 4.533C3.601 3.19 4.788 2.106 6.2 1.4C7.378 0.805 8.68 0.497 10 0.5H10.5C12.584 0.615 14.553 1.495 16.029 2.971C17.505 4.447 18.385 6.416 18.5 8.5V9Z"/>
    </svg>`,

    share: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M17.5 5.833V0.5H12.167M17.5 0.5L7.723 10.278"/>
      <path d="M8.5 2.5H2.5C1.4 2.5 0.5 3.4 0.5 4.5V15.5C0.5 16.6 1.4 17.5 2.5 17.5H13.5C14.6 17.5 15.5 16.6 15.5 15.5V9.5"/>
    </svg>`,

    close: `<svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.5 0.5L0.5 12.5M0.5 0.5L12.5 12.5"/>
    </svg>`,

    send: `<svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10.5" cy="10.5" r="10" stroke="#0183ff" stroke-width="1.2"/>
      <line x1="10.5" y1="5.3" x2="10.5" y2="15.7" stroke="#0183ff" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="5.3" y1="10.5" x2="15.7" y2="10.5" stroke="#0183ff" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`,

    mic: `<svg width="16" height="20" viewBox="0 0 16 20" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="1" width="6" height="10" rx="3"/>
      <path d="M1 9C1 13.4183 4.13401 17 8 17C11.866 17 15 13.4183 15 9"/>
      <line x1="8" y1="17" x2="8" y2="19"/>
      <line x1="5" y1="19" x2="11" y2="19"/>
    </svg>`,
  };

  /* ─── Agent response data ─────────────────────────────────────────────────── */
  const AGENT_TURNS = {
    greet: {
      thinkingMs: 800,
      agentName: 'HR Context Agent',
      steps: ['Checking calendar context', 'Loading user profile'],
      blocks: [
        { type: 'text', text: 'Hello!\nI hope your day is off to a great start! Since it\'s Thursday, remember - you\'re doing great so far 🌟' },
        { type: 'suggestions', items: ['Create lobbies', 'Show team summary', 'Compare departments', 'Draft an update'] },
      ],
    },
    lobbies: {
      thinkingMs: 1600,
      agentName: 'Lobby Configuration Agent',
      steps: ['Fetching active lobbies', 'Loading occupancy data', 'Calculating utilization'],
      blocks: [
        { type: 'text', text: 'Here are the current lobby configurations across your offices:' },
        {
          type: 'lobbies',
          title: 'Office Lobbies',
          items: [
            { name: 'Engineering Hub', color: '#3A7DFF', count: 24, manager: 'Priya S.' },
            { name: 'Design Studio', color: '#7E5AF3', count: 12, manager: 'Karan M.' },
            { name: 'Sales Floor', color: '#22C55E', count: 18, manager: 'Ananya R.' },
            { name: 'HR & Admin', color: '#F59E0B', count: 8, manager: 'Vikram T.' },
          ],
        },
        { type: 'suggestions', items: ['Create new lobby', 'Edit Engineering Hub', 'View utilization'] },
      ],
    },
    summary: {
      thinkingMs: 2000,
      agentName: 'Analytics Summariser Agent',
      steps: ['Pulling workforce metrics', 'Running trend analysis', 'Generating summary'],
      blocks: [
        { type: 'text', text: 'Here\'s your team snapshot as of today:' },
        {
          type: 'stats',
          title: 'Team Overview',
          items: [
            { label: 'Total Headcount', value: '847', trend: 'up' },
            { label: 'Active Today', value: '612', trend: 'up' },
            { label: 'On Leave', value: '43', trend: 'flat' },
            { label: 'Attrition (MTD)', value: '2.1%', trend: 'down' },
          ],
        },
        { type: 'suggestions', items: ['Drill into attrition', 'Show department breakdown', 'Export report'] },
      ],
    },
    compare: {
      thinkingMs: 2400,
      agentName: 'Department Analytics Agent',
      steps: ['Fetching department data', 'Normalizing metrics', 'Building comparison chart'],
      blocks: [
        { type: 'text', text: 'Here\'s the performance score comparison across departments:' },
        {
          type: 'chart',
          title: 'Department Performance (%)',
          bars: [
            { label: 'Eng', value: 87 },
            { label: 'Design', value: 79 },
            { label: 'Sales', value: 93 },
            { label: 'HR', value: 71 },
            { label: 'Ops', value: 85 },
          ],
        },
        { type: 'suggestions', items: ['Show headcount', 'View attrition by dept', 'Download data'] },
      ],
    },
    draft: {
      thinkingMs: 1800,
      agentName: 'Communication Drafting Agent',
      steps: ['Analyzing context', 'Loading tone guidelines', 'Drafting message'],
      blocks: [
        { type: 'text', text: 'Here\'s a draft update for your team:' },
        {
          type: 'text',
          text: '---\nHi team,\n\nJust a quick update — we\'re wrapping up a strong quarter with great numbers across performance and attendance. A few upcoming dates to note:\n\n• Appraisal window opens June 3rd\n• Town hall scheduled for June 10th\n• Leave planning for Q3 due June 15th\n\nThanks for your continued effort.\n\nBest,\nHR Team\n---',
        },
        {
          type: 'confirm',
          title: 'Send this update?',
          description: 'This will be sent to all 847 employees via the notification centre.',
        },
      ],
    },
    employees: {
      thinkingMs: 1400,
      agentName: 'Employee Records Agent',
      steps: ['Querying employee database', 'Filtering pending actions'],
      blocks: [
        { type: 'text', text: 'Employees with pending actions this week:' },
        {
          type: 'list',
          title: 'Pending Actions',
          items: [
            { title: 'Rahul Sharma', subtitle: 'Goal setting overdue', meta: '3 days' },
            { title: 'Sneha Patel', subtitle: 'Appraisal form incomplete', meta: '1 day' },
            { title: 'Arjun Nair', subtitle: 'Documents not submitted', meta: '5 days' },
            { title: 'Divya Menon', subtitle: 'Training module pending', meta: '2 days' },
          ],
        },
        { type: 'suggestions', items: ['Send reminders', 'View all overdue', 'Filter by team'] },
      ],
    },
    fallback: {
      thinkingMs: 1200,
      agentName: 'General HR Agent',
      steps: ['Understanding request', 'Searching knowledge base'],
      blocks: [
        { type: 'text', text: 'I can help you with that. Here are some things I can assist with right now:' },
        { type: 'suggestions', items: ['Show team summary', 'Employee actions', 'Compare departments', 'Draft an update'] },
      ],
    },

    // ── Create with AI entry point ────────────────────────────────────────────
    createWithAI: {
      thinkingMs: 2800,
      agentName: 'Lobby Architect',
      steps: [
        'Loading FY26 Q4 Engineering Calibration roster',
        'Reading existing lobby coverage',
        'Detecting available grouping criteria',
      ],
      blocks: [
        { type: 'text', text: 'I\'m ready to create lobbies for FY26 Q4 Engineering Calibration.\n\nHow would you like to group employees into lobbies?' },
        { type: 'suggestions', items: ['Standard Role Based', 'Employee Criteria', 'By Department', 'Let AI decide'] },
      ],
    },

    // ── Standard Role Based follow-up ────────────────────────────────────────
    roleBasedLobbies: {
      thinkingMs: 3800,
      agentName: 'Lobby Architect',
      steps: [
        'Scanning 40 calibration-eligible employees',
        'Grouping by designation / job family',
        'Checking minimum lobby size (≥4)',
        'Assigning moderators from HRBP pool',
      ],
      blocks: [
        { type: 'text', text: 'Found 4 role groups meeting the minimum threshold. Here\'s the suggested layout:' },
        {
          type: 'lobbies',
          title: 'Suggested Lobbies (4)',
          items: [
            { name: 'Staff Engineers', color: '#3A7DFF', count: 10, manager: 'Priya Sharma' },
            { name: 'Senior Engineers', color: '#7E5AF3', count: 12, manager: 'David Kim' },
            { name: 'Engineering Managers', color: '#22C55E', count: 8, manager: 'Sarah Chen' },
            { name: 'IC4/IC5 Band', color: '#F59E0B', count: 10, manager: 'Aisha Iyer' },
          ],
        },
        {
          type: 'confirm',
          title: 'Create these 4 lobbies?',
          description: 'Moderators will be notified automatically. Lobbies stay in sync as roster changes.',
          confirmLabel: 'Create Lobbies',
          cancelLabel: 'Adjust grouping',
        },
      ],
    },

    // ── Employee Criteria follow-up ──────────────────────────────────────────
    employeeCriteriaLobbies: {
      thinkingMs: 2600,
      agentName: 'Lobby Architect',
      steps: [
        'Loading employee segment definitions',
        'Matching employees to segments',
        'Building lobby groups',
      ],
      blocks: [
        { type: 'text', text: 'Based on your employee segments I found 3 groups. Which segment would you like to use as the primary criteria?' },
        { type: 'suggestions', items: ['APAC Region (18)', 'Senior Band L5+ (14)', 'New Joiners <1yr (8)', 'Use all three'] },
      ],
    },

    // ── Department / AI-decide follow-up ────────────────────────────────────
    aiDecideLobbies: {
      thinkingMs: 4200,
      agentName: 'Lobby Architect',
      steps: [
        'Running clustering model on employee attributes',
        'Optimising for lobby balance (8–15 members)',
        'Minimising cross-manager overlap',
        'Finalising suggested groupings',
      ],
      blocks: [
        { type: 'text', text: 'I\'ve optimised 40 employees into 4 balanced lobbies with minimal reporting-line overlap:' },
        {
          type: 'lobbies',
          title: 'AI-Suggested Lobbies (4)',
          items: [
            { name: 'Lobby A — APAC IC', color: '#3A7DFF', count: 11, manager: 'Priya Sharma' },
            { name: 'Lobby B — NA IC', color: '#7E5AF3', count: 10, manager: 'David Kim' },
            { name: 'Lobby C — Managers', color: '#22C55E', count: 10, manager: 'Sarah Chen' },
            { name: 'Lobby D — Staff+', color: '#F59E0B', count: 9, manager: 'Aisha Iyer' },
          ],
        },
        {
          type: 'confirm',
          title: 'Create these 4 lobbies?',
          description: 'Moderators will be notified automatically. Lobbies stay in sync as roster changes.',
          confirmLabel: 'Create Lobbies',
          cancelLabel: 'Adjust grouping',
        },
      ],
    },
  };

  function planResponse(text) {
    const t = (text || '').toLowerCase();
    if (text === '__create_lobbies_ai__') return AGENT_TURNS.createWithAI;
    if (/standard role|role based/.test(t)) return AGENT_TURNS.roleBasedLobbies;
    if (/employee criteria|employee group/.test(t)) return AGENT_TURNS.employeeCriteriaLobbies;
    if (/department|let ai|ai decide/.test(t)) return AGENT_TURNS.aiDecideLobbies;
    if (/hi|hello|hey/.test(t)) return AGENT_TURNS.greet;
    if (/lobb/.test(t)) return AGENT_TURNS.lobbies;
    if (/summary|overview|status|snapshot/.test(t)) return AGENT_TURNS.summary;
    if (/compare|chart|breakdown/.test(t)) return AGENT_TURNS.compare;
    if (/draft|email|message|update|send/.test(t)) return AGENT_TURNS.draft;
    if (/employee|pending|overdue|people/.test(t)) return AGENT_TURNS.employees;
    return AGENT_TURNS.fallback;
  }

  /* ─── DOM builders ───────────────────────────────────────────────────────── */
  function buildPanel() {
    // Backdrop
    backdropEl = document.createElement('div');
    backdropEl.id = 'agent-chat-backdrop';
    backdropEl.addEventListener('click', closeAgentChat);

    // Panel
    panelEl = document.createElement('div');
    panelEl.id = 'agent-chat-panel';

    // Header
    const header = document.createElement('div');
    header.className = 'ac-header';

    const bgFull = document.createElement('div');
    bgFull.className = 'ac-header-bg-full';
    const bgRight = document.createElement('div');
    bgRight.className = 'ac-header-bg-right';

    const headerContent = document.createElement('div');
    headerContent.className = 'ac-header-content';

    // Left side
    const headerLeft = document.createElement('div');
    headerLeft.className = 'ac-header-left';

    const collapseBtn = document.createElement('button');
    collapseBtn.className = 'ac-collapse-btn';
    collapseBtn.title = 'Collapse';
    collapseBtn.innerHTML = SVG.sparkle;
    collapseBtn.addEventListener('click', closeAgentChat);

    const historyBtn = document.createElement('button');
    historyBtn.className = 'ac-history-btn';
    historyBtn.title = 'History';
    historyBtn.innerHTML = SVG.history;

    headerLeft.appendChild(collapseBtn);
    headerLeft.appendChild(historyBtn);

    // Right side
    const headerRight = document.createElement('div');
    headerRight.className = 'ac-header-right';

    const chatBtn = document.createElement('button');
    chatBtn.className = 'ac-icon-btn';
    chatBtn.title = 'New chat';
    chatBtn.innerHTML = SVG.chatBubble;

    const shareBtn = document.createElement('button');
    shareBtn.className = 'ac-icon-btn';
    shareBtn.title = 'Share';
    shareBtn.innerHTML = SVG.share;

    const closeBtn = document.createElement('button');
    closeBtn.className = 'ac-icon-btn';
    closeBtn.title = 'Close';
    closeBtn.innerHTML = SVG.close;
    closeBtn.addEventListener('click', closeAgentChat);

    headerRight.appendChild(chatBtn);
    headerRight.appendChild(shareBtn);
    headerRight.appendChild(closeBtn);

    headerContent.appendChild(headerLeft);
    headerContent.appendChild(headerRight);

    header.appendChild(bgFull);
    header.appendChild(bgRight);
    header.appendChild(headerContent);

    // Conversation
    conversationEl = document.createElement('div');
    conversationEl.className = 'ac-conversation';

    const glowBlob = document.createElement('div');
    glowBlob.className = 'ac-glow-blob';
    conversationEl.appendChild(glowBlob);

    // Input area
    const inputArea = document.createElement('div');
    inputArea.className = 'ac-input-area';

    const inputContainer = document.createElement('div');
    inputContainer.className = 'ac-input-container';

    textareaEl = document.createElement('textarea');
    textareaEl.className = 'ac-textarea';
    textareaEl.rows = 1;
    textareaEl.placeholder = 'Ask anything about your workforce…';
    textareaEl.addEventListener('input', onTextareaInput);
    textareaEl.addEventListener('keydown', onTextareaKeydown);

    const micBtn = document.createElement('button');
    micBtn.className = 'ac-mic-btn';
    micBtn.title = 'Voice input';
    micBtn.innerHTML = SVG.mic;

    sendBtnEl = document.createElement('button');
    sendBtnEl.className = 'ac-send-btn';
    sendBtnEl.title = 'Send';
    sendBtnEl.disabled = true;
    sendBtnEl.innerHTML = SVG.send;
    sendBtnEl.addEventListener('click', () => send());

    inputContainer.appendChild(textareaEl);
    inputContainer.appendChild(micBtn);
    inputContainer.appendChild(sendBtnEl);
    inputArea.appendChild(inputContainer);

    panelEl.appendChild(header);
    panelEl.appendChild(conversationEl);
    panelEl.appendChild(inputArea);

    document.body.appendChild(backdropEl);
    document.body.appendChild(panelEl);

    // ESC key listener
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) closeAgentChat();
    });
  }

  /* ─── Input handlers ─────────────────────────────────────────────────────── */
  function onTextareaInput() {
    textareaEl.style.height = 'auto';
    textareaEl.style.height = Math.min(textareaEl.scrollHeight, 105) + 'px';
    sendBtnEl.disabled = textareaEl.value.trim() === '' || isBusy;
  }

  function onTextareaKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!sendBtnEl.disabled) send();
    }
  }

  /* ─── Message rendering ──────────────────────────────────────────────────── */
  function appendUserMessage(text) {
    const div = document.createElement('div');
    div.className = 'ac-user-msg';
    div.textContent = text;
    conversationEl.appendChild(div);
    scrollToBottom();
    return div;
  }

  function renderBlock(block) {
    switch (block.type) {
      case 'text': return renderTextBlock(block);
      case 'suggestions': return renderSuggestions(block);
      case 'stats': return renderStats(block);
      case 'list': return renderList(block);
      case 'lobbies': return renderLobbies(block);
      case 'confirm': return renderConfirm(block);
      case 'chart': return renderChart(block);
      default: return null;
    }
  }

  function renderTextBlock(block) {
    const div = document.createElement('div');
    div.className = 'ac-text-block';
    div.textContent = block.text;
    return div;
  }

  function renderSuggestions(block) {
    const wrap = document.createElement('div');
    wrap.className = 'ac-suggestions';
    (block.items || []).forEach((item) => {
      const btn = document.createElement('button');
      btn.className = 'ac-chip';
      btn.textContent = item;
      btn.addEventListener('click', () => send(item));
      wrap.appendChild(btn);
    });
    return wrap;
  }

  function renderStats(block) {
    const card = makeCard(block.title);
    const grid = document.createElement('div');
    grid.className = 'ac-stats-grid';
    (block.items || []).forEach((item) => {
      const tile = document.createElement('div');
      tile.className = 'ac-stat-tile';

      const label = document.createElement('div');
      label.className = 'ac-stat-label';
      label.textContent = item.label;

      const row = document.createElement('div');
      row.className = 'ac-stat-value-row';

      const val = document.createElement('span');
      val.className = 'ac-stat-value';
      val.textContent = item.value;

      const trend = document.createElement('span');
      if (item.trend === 'up') { trend.className = 'ac-trend-up'; trend.textContent = '↑'; }
      else if (item.trend === 'down') { trend.className = 'ac-trend-down'; trend.textContent = '↓'; }
      else { trend.className = 'ac-trend-flat'; trend.textContent = '—'; }

      row.appendChild(val);
      row.appendChild(trend);
      tile.appendChild(label);
      tile.appendChild(row);
      grid.appendChild(tile);
    });
    card.appendChild(grid);
    return card;
  }

  function renderList(block) {
    const card = makeCard(block.title);
    const listWrap = document.createElement('div');
    listWrap.className = 'ac-list-items';
    (block.items || []).forEach((item) => {
      const row = document.createElement('div');
      row.className = 'ac-list-item';

      const left = document.createElement('div');
      left.className = 'ac-list-item-left';

      const title = document.createElement('div');
      title.className = 'ac-list-item-title';
      title.textContent = item.title;
      left.appendChild(title);

      if (item.subtitle) {
        const sub = document.createElement('div');
        sub.className = 'ac-list-item-subtitle';
        sub.textContent = item.subtitle;
        left.appendChild(sub);
      }

      row.appendChild(left);

      if (item.meta) {
        const meta = document.createElement('div');
        meta.className = 'ac-list-item-meta';
        meta.textContent = item.meta;
        row.appendChild(meta);
      }

      listWrap.appendChild(row);
    });
    card.appendChild(listWrap);
    return card;
  }

  function renderLobbies(block) {
    const card = makeCard(block.title);
    const grid = document.createElement('div');
    grid.className = 'ac-lobbies-grid';
    (block.items || []).forEach((item) => {
      const tile = document.createElement('div');
      tile.className = 'ac-lobby-tile';

      const nameRow = document.createElement('div');
      nameRow.className = 'ac-lobby-name-row';

      const dot = document.createElement('div');
      dot.className = 'ac-lobby-dot';
      dot.style.background = item.color || '#3A7DFF';

      const name = document.createElement('span');
      name.className = 'ac-lobby-name';
      name.textContent = item.name;

      nameRow.appendChild(dot);
      nameRow.appendChild(name);

      const meta = document.createElement('div');
      meta.className = 'ac-lobby-meta';
      meta.textContent = `${item.count} users · ${item.manager}`;

      tile.appendChild(nameRow);
      tile.appendChild(meta);
      grid.appendChild(tile);
    });
    card.appendChild(grid);
    return card;
  }

  function renderConfirm(block) {
    const card = makeCard(block.title);

    const desc = document.createElement('div');
    desc.className = 'ac-confirm-desc';
    desc.textContent = block.description;

    const btns = document.createElement('div');
    btns.className = 'ac-confirm-btns';

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'ac-btn-confirm';
    confirmBtn.textContent = 'Confirm';
    confirmBtn.addEventListener('click', () => {
      send('Confirmed. Please send the update.');
      card.remove();
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'ac-btn-cancel';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => {
      send('Cancel that.');
      card.remove();
    });

    btns.appendChild(confirmBtn);
    btns.appendChild(cancelBtn);
    card.appendChild(desc);
    card.appendChild(btns);
    return card;
  }

  function renderChart(block) {
    const card = makeCard(block.title);
    const barsWrap = document.createElement('div');
    barsWrap.className = 'ac-chart-bars';

    const max = Math.max(...(block.bars || []).map((b) => b.value));
    (block.bars || []).forEach((bar) => {
      const col = document.createElement('div');
      col.className = 'ac-chart-col';

      const valLabel = document.createElement('div');
      valLabel.className = 'ac-chart-value';
      valLabel.textContent = bar.value + '%';

      const barEl = document.createElement('div');
      barEl.className = 'ac-chart-bar';
      barEl.style.height = Math.round((bar.value / max) * 80) + 'px';

      const label = document.createElement('div');
      label.className = 'ac-chart-label';
      label.textContent = bar.label;

      col.appendChild(valLabel);
      col.appendChild(barEl);
      col.appendChild(label);
      barsWrap.appendChild(col);
    });

    card.appendChild(barsWrap);
    return card;
  }

  function makeCard(title) {
    const card = document.createElement('div');
    card.className = 'ac-card';
    if (title) {
      const t = document.createElement('div');
      t.className = 'ac-card-title';
      t.textContent = title;
      card.appendChild(t);
    }
    return card;
  }

  function appendAssistantBlocks(blocks) {
    const container = document.createElement('div');
    container.className = 'ac-assistant-container';
    blocks.forEach((block) => {
      const el = renderBlock(block);
      if (el) container.appendChild(el);
    });
    conversationEl.appendChild(container);
    scrollToBottom();
  }

  /* ─── Thinking card ──────────────────────────────────────────────────────── */
  function createThinkingCard(agentName, steps) {
    const card = document.createElement('div');
    card.className = 'ac-thinking-card';

    // Header
    const header = document.createElement('div');
    header.className = 'ac-thinking-header';

    const headerLeft = document.createElement('div');
    headerLeft.className = 'ac-thinking-header-left';

    const sparkleWrap = document.createElement('span');
    sparkleWrap.className = 'ac-sparkle-pulse';
    sparkleWrap.innerHTML = SVG.sparkleSmall('#A78BFA');

    const title = document.createElement('span');
    title.className = 'ac-thinking-title';
    title.textContent = 'Super Agent is working…';

    headerLeft.appendChild(sparkleWrap);
    headerLeft.appendChild(title);

    const timer = document.createElement('span');
    timer.className = 'ac-thinking-timer';
    timer.textContent = '0s';

    header.appendChild(headerLeft);
    header.appendChild(timer);

    // Agent name row
    const agentRow = document.createElement('div');
    agentRow.className = 'ac-thinking-agent-row';
    agentRow.innerHTML = SVG.sparkleSmall('rgba(255,255,255,0.5)');
    const agentNameEl = document.createElement('span');
    agentNameEl.className = 'ac-thinking-agent-name';
    agentNameEl.textContent = agentName;
    agentRow.appendChild(agentNameEl);

    // Steps container
    const stepsEl = document.createElement('div');
    stepsEl.className = 'ac-thinking-steps';

    card.appendChild(header);
    card.appendChild(agentRow);
    card.appendChild(stepsEl);

    // Start timer
    let elapsed = 0;
    thinkingTimerInterval = setInterval(() => {
      elapsed++;
      timer.textContent = elapsed + 's';
    }, 1000);

    card._timer = thinkingTimerInterval;
    card._stepsEl = stepsEl;
    card._timerEl = timer;
    card._elapsed = () => elapsed;

    return card;
  }

  function animateThinkingSteps(card, steps, totalMs) {
    const stepsEl = card._stepsEl;
    const perStep = Math.floor(totalMs / (steps.length + 1));

    steps.forEach((stepText, i) => {
      // Show step as active after delay
      setTimeout(() => {
        const stepEl = document.createElement('div');
        stepEl.className = 'ac-step ac-step-active';

        const dots = document.createElement('span');
        dots.className = 'ac-dots';
        dots.innerHTML = '<span class="ac-dot"></span><span class="ac-dot"></span><span class="ac-dot"></span>';

        const textEl = document.createElement('span');
        textEl.textContent = stepText;

        stepEl.appendChild(dots);
        stepEl.appendChild(textEl);
        stepsEl.appendChild(stepEl);
        scrollToBottom();

        // Mark done after another delay
        setTimeout(() => {
          stepEl.className = 'ac-step ac-step-done';
          stepEl.innerHTML = '';
          const check = document.createElement('span');
          check.className = 'ac-step-check';
          check.textContent = '✓';
          const txt = document.createElement('span');
          txt.textContent = stepText;
          stepEl.appendChild(check);
          stepEl.appendChild(txt);
        }, perStep * 0.7);
      }, i * perStep);
    });
  }

  function collapseThinkingCard(card, stepCount, elapsed) {
    clearInterval(card._timer);

    card.innerHTML = '';

    const pill = document.createElement('div');
    pill.className = 'ac-thinking-pill';

    const sparkle = document.createElement('span');
    sparkle.innerHTML = SVG.sparkleSmall('#A78BFA');

    const text = document.createElement('span');
    text.className = 'ac-pill-text';
    text.textContent = `${stepCount} Tasks Completed · Took ${elapsed}s`;

    const chevron = document.createElement('span');
    chevron.className = 'ac-pill-chevron';
    chevron.textContent = '▼';

    pill.appendChild(sparkle);
    pill.appendChild(text);
    pill.appendChild(chevron);

    let expanded = false;
    pill.addEventListener('click', () => {
      expanded = !expanded;
      chevron.classList.toggle('open', expanded);
      if (expanded && !card._stepsExpanded) {
        card._stepsExpanded = document.createElement('div');
        card._stepsExpanded.className = 'ac-thinking-collapsed';
        card._stepsExpanded.innerHTML = '<div style="color:#a6a6a6;font-size:11px;margin-top:4px">Steps completed successfully.</div>';
        card.appendChild(card._stepsExpanded);
      } else if (!expanded && card._stepsExpanded) {
        card._stepsExpanded.remove();
        card._stepsExpanded = null;
      }
    });

    card.appendChild(pill);
  }

  /* ─── Send flow ──────────────────────────────────────────────────────────── */
  function send(textOverride) {
    const text = textOverride !== undefined ? textOverride : textareaEl.value.trim();
    if (!text || isBusy) return;

    if (!textOverride) {
      textareaEl.value = '';
      textareaEl.style.height = 'auto';
    }
    sendBtnEl.disabled = true;
    isBusy = true;

    const turn = planResponse(text);
    // Sentinel messages are invisible — don't render a user bubble
    if (text !== '__create_lobbies_ai__') {
      appendUserMessage(text);
    }

    // Thinking card
    const thinkingCard = createThinkingCard(turn.agentName, turn.steps);
    conversationEl.appendChild(thinkingCard);
    scrollToBottom();

    animateThinkingSteps(thinkingCard, turn.steps, turn.thinkingMs);

    setTimeout(() => {
      const elapsed = thinkingCard._elapsed ? thinkingCard._elapsed() : Math.round(turn.thinkingMs / 1000);
      collapseThinkingCard(thinkingCard, turn.steps.length, elapsed);

      setTimeout(() => {
        appendAssistantBlocks(turn.blocks);
        isBusy = false;
        sendBtnEl.disabled = textareaEl.value.trim() === '';
      }, 250);
    }, turn.thinkingMs);
  }

  /* ─── Scroll ─────────────────────────────────────────────────────────────── */
  function scrollToBottom() {
    requestAnimationFrame(() => {
      conversationEl.scrollTop = conversationEl.scrollHeight;
    });
  }

  /* ─── Public API ─────────────────────────────────────────────────────────── */
  function openAgentChat(initialText) {
    if (!panelEl) buildPanel();

    if (!isOpen) {
      isOpen = true;
      panelEl.classList.add('open');
      backdropEl.classList.add('open');

      requestAnimationFrame(() => {
        if (textareaEl) textareaEl.focus();
      });
    }

    // Show initial greeting on first open
    if (firstOpen) {
      firstOpen = false;
      const greet = AGENT_TURNS.greet;
      appendAssistantBlocks(greet.blocks);
    }

    // Pre-send text if provided
    if (initialText && typeof initialText === 'string' && initialText.trim()) {
      setTimeout(() => send(initialText), 350);
    }
  }

  function closeAgentChat() {
    if (!isOpen) return;
    isOpen = false;
    panelEl.classList.remove('open');
    backdropEl.classList.remove('open');

    if (thinkingTimerInterval) {
      clearInterval(thinkingTimerInterval);
      thinkingTimerInterval = null;
    }
  }

  function toggleAgentChat(initialText) {
    if (isOpen) {
      closeAgentChat();
    } else {
      openAgentChat(initialText);
    }
  }

  /* ─── Expose globals ─────────────────────────────────────────────────────── */
  window.openAgentChat = openAgentChat;
  window.closeAgentChat = closeAgentChat;
  window.toggleAgentChat = toggleAgentChat;

  /* ─── Auto-init styles ────────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectStyles);
  } else {
    injectStyles();
  }
})();
