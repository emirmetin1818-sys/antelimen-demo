import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  Zap,
  Lock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Code2,
  Copy,
  Check,
  Sliders,
  Cpu,
  Database,
  Clock,
  AlertTriangle,
  RefreshCw,
  X,
  Activity,
  FileJson,
  Sparkles,
} from 'lucide-react';

// ============================================================================
// UTILITY HELPERS & FORMATTERS
// ============================================================================

const formatCurrency = (val, showDecimals = true) => {
  const num = Number(val) || 0;
  const isNeg = num < 0;
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
  return `${isNeg ? '-' : ''}$${formatted}`;
};

const formatCompactDollar = (val) => {
  const num = Number(val) || 0;
  const isNeg = num < 0;
  const abs = Math.abs(num);
  const hasCents = Math.abs(abs - Math.round(abs)) > 0.001;
  return `${isNeg ? '-' : ''}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })}`;
};

const formatTimestamp = (date = new Date()) => {
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(
    date.getMilliseconds(),
    3
  )}`;
};

const generateDecisionId = () => {
  const chars = '0123456789abcdef';
  let out = 'dec_';
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

const randomLatency = (min = 2.1, max = 3.9) =>
  Number((min + Math.random() * (max - min)).toFixed(1));

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Cubic Bezier evaluator for frame-accurate packet animation
const evalCubicBezier = (t, x0, y0, cx1, cy1, cx2, cy2, x1, y1) => {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * x0 + 3 * uu * t * cx1 + 3 * u * tt * cx2 + ttt * x1,
    y: uuu * y0 + 3 * uu * t * cy1 + 3 * u * tt * cy2 + ttt * y1,
  };
};

// ============================================================================
// BRAND MARK (EXACT RECREATION OF UPLOADED ANTELIMEN LOGO)
// ============================================================================

const AntelimenLogo = ({ className = 'h-9 w-auto' }) => (
  <svg
    viewBox="0 0 184 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Antelimen"
  >
    <text
      x="2"
      y="30"
      fill="#111912"
      fontFamily="'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
      fontSize="33"
      fontWeight="700"
      letterSpacing="-1.1"
    >
      Antelimen
    </text>
    {/* Forest-sage budget threshold line */}
    <rect x="4" y="37.5" width="49" height="3.6" rx="1.8" fill="#526B56" />
    {/* Coral hard-limit stop dot */}
    <circle cx="54.5" cy="39.3" r="3.6" fill="#EB6B56" />
  </svg>
);

// ============================================================================
// SMOOTH ANIMATED CURRENCY DISPLAY
// ============================================================================

const AnimatedCurrency = ({ value, compact = false, className = '' }) => {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const startVal = currentRef.current;
    const endVal = value;
    if (Math.abs(startVal - endVal) < 0.001) {
      setDisplay(endVal);
      return;
    }

    const duration = 340;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + (endVal - startVal) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = endVal;
        setDisplay(endVal);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {compact ? formatCompactDollar(display) : formatCurrency(display)}
    </span>
  );
};

// ============================================================================
// DEVELOPER JSON SYNTAX HIGHLIGHTER
// ============================================================================

const JsonSyntaxView = ({ data }) => {
  const [copied, setCopied] = useState(false);
  const jsonString = useMemo(() => JSON.stringify(data, null, 2), [data]);

  const handleCopy = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const renderHighlighted = (str) => {
    const lines = str.split('\n');
    return lines.map((line, idx) => {
      const keyMatch = line.match(/^(\s*)"([^"]+)":\s*(.*)$/);
      if (!keyMatch) {
        return (
          <div key={idx} className="leading-5">
            <span className="text-[#78907A]">{line}</span>
          </div>
        );
      }
      const [, indent, key, val] = keyMatch;
      let valNode;
      if (val.startsWith('"')) {
        const isCrimson = val.includes('DECLINED');
        const isAmber = val.includes('RESERVED') || val.includes('OVERRIDE');
        const isGreen = val.includes('APPROVED') || val.includes('RECONCILED');
        const colorClass = isCrimson
          ? 'text-[#F87171]'
          : isAmber
          ? 'text-[#FBBF24]'
          : isGreen
          ? 'text-[#86EFAC]'
          : 'text-[#D7E8CD]';
        valNode = <span className={colorClass}>{val}</span>;
      } else if (/^-?\d/.test(val)) {
        valNode = <span className="text-[#93C5FD]">{val}</span>;
      } else if (val.startsWith('true') || val.startsWith('false')) {
        valNode = <span className="text-[#FDBA74]">{val}</span>;
      } else {
        valNode = <span className="text-[#9CA3AF]">{val}</span>;
      }

      return (
        <div key={idx} className="leading-5">
          <span>{indent}</span>
          <span className="text-[#86B88D]">"{key}"</span>
          <span className="text-[#6B826D]">: </span>
          {valNode}
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#132215] text-[#E4F0DC] rounded-xl border border-[#27402A] overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#192D1C] border-b border-[#27402A]">
        <div className="flex items-center gap-2">
          <FileJson className="w-3.5 h-3.5 text-[#86EFAC]" />
          <span className="text-[11px] font-mono font-medium tracking-wide uppercase text-[#C7DFBF]">
            Control Layer Webhook Payload
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[11px] font-medium px-2 py-1 rounded-md bg-[#233D27] hover:bg-[#2E4F33] text-[#D7E8CD] transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-[#86EFAC]" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy JSON'}
        </button>
      </div>
      <pre className="p-3.5 text-[11.5px] font-mono overflow-auto max-h-[260px] custom-dark-scroll">
        {renderHighlighted(jsonString)}
      </pre>
    </div>
  );
};

// ============================================================================
// INITIAL SCENARIO CONFIGURATIONS & AUDIT SEEDS
// ============================================================================

const createInitialState = (scenario, customBudget = 400) => {
  const now = new Date();
  const earlier1 = new Date(now.getTime() - 142000);
  const earlier2 = new Date(now.getTime() - 68000);

  if (scenario === 'gate') {
    const seedAudit = [
      {
        id: 'dec_8492b204',
        timestamp: formatTimestamp(earlier2),
        isoTime: earlier2.toISOString(),
        source: 'Provider B · Document Synthesis',
        category: 'Model',
        action: 'APPROVED',
        amount: 180,
        signedDisplay: '-$180.00',
        balanceAfter: 120,
        latency: 2.9,
        payload: {
          event: 'budget.decision.approved',
          decision_id: 'dec_8492b204',
          job_id: 'JOB-8492',
          workflow: 'supplier_screening',
          timestamp: earlier2.toISOString(),
          actor: { source: 'Provider B · Document Synthesis', category: 'model_api', provider: 'provider_b' },
          financials: { currency: 'USD', requested_amount: 180.0, job_budget: 500.0, balance_after: 120.0 },
          enforcement: { decision: 'APPROVED', lock_mode: 'atomic_reservation', latency_ms: 2.9 },
        },
      },
      {
        id: 'dec_8492a101',
        timestamp: formatTimestamp(earlier1),
        isoTime: earlier1.toISOString(),
        source: 'Provider A · Reasoning Model',
        category: 'Model',
        action: 'APPROVED',
        amount: 200,
        signedDisplay: '-$200.00',
        balanceAfter: 300,
        latency: 2.4,
        payload: {
          event: 'budget.decision.approved',
          decision_id: 'dec_8492a101',
          job_id: 'JOB-8492',
          workflow: 'supplier_screening',
          timestamp: earlier1.toISOString(),
          actor: { source: 'Provider A · Reasoning Model', category: 'model_api', provider: 'provider_a' },
          financials: { currency: 'USD', requested_amount: 200.0, job_budget: 500.0, balance_after: 300.0 },
          enforcement: { decision: 'APPROVED', lock_mode: 'atomic_reservation', latency_ms: 2.4 },
        },
      },
    ];

    return {
      jobId: 'JOB-8492',
      jobName: 'Supplier Screening',
      budget: 500,
      modelSpent: 380,
      dataSpent: 0,
      reserved: 0,
      ledgerStatus: 'READY',
      ledgerMessage: 'Shared cap active. Monitoring incoming model & paid data requests.',
      lastLatency: 2.9,
      overrideActive: false,
      overrideReason: '',
      // Scenario 1 specific phase: 'idle' | 'checking' | 'declined' | 'overriding' | 'overridden'
      s1Phase: 'idle',
      // Scenario 2 specific
      s2Phase: 'idle',
      s2AgentAStatus: 'idle',
      s2AgentBStatus: 'idle',
      // Scenario 3 specific
      s3LastApproved: null,
      s3LastDeclined: null,
      s3ApprovedCount: 0,
      s3DeclinedCount: 0,
      auditLog: seedAudit,
    };
  }

  if (scenario === 'parallel') {
    const seedAudit = [
      {
        id: 'dec_9104p091',
        timestamp: formatTimestamp(earlier1),
        isoTime: earlier1.toISOString(),
        source: 'Baseline Screening Pipeline (Models)',
        category: 'Model',
        action: 'APPROVED',
        amount: 380,
        signedDisplay: '-$380.00',
        balanceAfter: 120,
        latency: 2.7,
        payload: {
          event: 'budget.decision.approved',
          decision_id: 'dec_9104p091',
          job_id: 'JOB-9104',
          workflow: 'multi_agent_due_diligence',
          timestamp: earlier1.toISOString(),
          actor: { source: 'Baseline Screening Pipeline', category: 'model_api' },
          financials: { currency: 'USD', settled_amount: 380.0, job_budget: 500.0, balance_after: 120.0 },
          enforcement: { decision: 'APPROVED', lock_mode: 'atomic_reservation', latency_ms: 2.7 },
        },
      },
    ];

    return {
      jobId: 'JOB-9104',
      jobName: 'Multi-Agent Due Diligence',
      budget: 500,
      modelSpent: 380,
      dataSpent: 0,
      reserved: 0,
      ledgerStatus: 'READY',
      ledgerMessage: 'Atomic lock armed. Ready to serialize concurrent agent requests.',
      lastLatency: 2.7,
      overrideActive: false,
      overrideReason: '',
      s1Phase: 'idle',
      // 'idle' | 'firing' | 'resolved' | 'reconciling' | 'reconciled'
      s2Phase: 'idle',
      s2AgentAStatus: 'idle', // 'idle' | 'in-flight' | 'reserved' | 'reconciled'
      s2AgentBStatus: 'idle', // 'idle' | 'in-flight' | 'declined'
      s3LastApproved: null,
      s3LastDeclined: null,
      s3ApprovedCount: 0,
      s3DeclinedCount: 0,
      auditLog: seedAudit,
    };
  }

  // Scenario 3: Live Sandbox
  return {
    jobId: 'JOB-7721',
    jobName: 'Live Screening Sandbox',
    budget: customBudget,
    modelSpent: 0,
    dataSpent: 0,
    reserved: 0,
    ledgerStatus: 'READY',
    ledgerMessage: 'Configure a shared job budget and fire live LLM or paid data requests.',
    lastLatency: null,
    overrideActive: false,
    overrideReason: '',
    s1Phase: 'idle',
    s2Phase: 'idle',
    s2AgentAStatus: 'idle',
    s2AgentBStatus: 'idle',
    s3LastApproved: null,
    s3LastDeclined: null,
    s3ApprovedCount: 0,
    s3DeclinedCount: 0,
    auditLog: [],
  };
};

// ============================================================================
// STATUS BADGE STYLING HELPERS
// ============================================================================

const ACTION_BADGE_STYLES = {
  APPROVED: 'bg-[#E4F0DC] text-[#1B4D29] border-[#B8D4A8]',
  RESERVED: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  DECLINED: 'bg-[#FDECEC] text-[#B91C1C] border-[#F5C2C2]',
  OVERRIDE: 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]',
  RECONCILED: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
};

const LEDGER_STATUS_STYLES = {
  READY: { bg: 'bg-[#FFFFFF]/80', text: 'text-[#1B3B1B]', border: 'border-[#B8D4A8]', dot: 'bg-[#2E6F40]' },
  CHECKING: { bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]', border: 'border-[#F59E0B]', dot: 'bg-[#D97706] animate-ping' },
  LOCKED: { bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]', border: 'border-[#F59E0B]', dot: 'bg-[#D97706]' },
  RESERVED: { bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]', border: 'border-[#FCD34D]', dot: 'bg-[#D97706]' },
  APPROVED: { bg: 'bg-[#2E6F40]', text: 'text-white', border: 'border-[#1B3B1B]', dot: 'bg-[#86EFAC]' },
  DECLINED: { bg: 'bg-[#FDECEC]', text: 'text-[#B91C1C]', border: 'border-[#F5C2C2]', dot: 'bg-[#DC2626]' },
  OVERRIDDEN: { bg: 'bg-[#FFF7ED]', text: 'text-[#9A3412]', border: 'border-[#FDBA74]', dot: 'bg-[#EA580C]' },
  RECONCILED: { bg: 'bg-[#2E6F40]', text: 'text-white', border: 'border-[#1B4D29]', dot: 'bg-[#86EFAC]' },
};

// ============================================================================
// LIVE JOB BUDGET HEADER BAR
// ============================================================================

const BudgetHeaderBar = ({ state, activeTab, onBudgetChange }) => {
  const { jobId, jobName, budget, modelSpent, dataSpent, reserved, overrideActive } = state;
  const totalCommitted = modelSpent + dataSpent + reserved;
  const remaining = budget - totalCommitted;
  const isOverBudget = remaining < 0;

  // Progress bar percentages (cap scale at max(budget, totalCommitted) so bar never overflows)
  const scaleMax = Math.max(budget, totalCommitted, 1);
  const modelPct = (modelSpent / scaleMax) * 100;
  const dataWithinBudget = Math.max(0, Math.min(dataSpent, Math.max(0, budget - modelSpent)));
  const dataOverrun = Math.max(0, totalCommitted - budget);
  const dataNormalPct = (dataWithinBudget / scaleMax) * 100;
  const reservedPct = (reserved / scaleMax) * 100;
  const overrunPct = (dataOverrun / scaleMax) * 100;

  return (
    <div className="bg-white rounded-xl border border-[#DCE5D5] shadow-[0_1px_3px_rgba(27,59,27,0.04)] px-5 py-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Job Identity & Sandbox Budget Slider */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#E4F0DC] text-[#1B3B1B] font-mono text-xs font-semibold border border-[#C6DDB8]">
              {jobId}
            </span>
            <h2 className="text-sm font-semibold text-[#1B3B1B] tracking-tight">{jobName}</h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
              isOverBudget
                ? 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]'
                : reserved > 0
                ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
                : 'bg-[#F5F8F2] text-[#2E6F40] border-[#DCE5D5]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isOverBudget ? 'bg-[#EA580C]' : reserved > 0 ? 'bg-[#D97706]' : 'bg-[#2E6F40]'
              }`}
            />
            {isOverBudget
              ? 'Authorized Override Active'
              : reserved > 0
              ? 'Atomic Hold Active'
              : 'Shared Budget Enforced'}
          </span>

          {activeTab === 'sandbox' && (
            <div className="flex items-center gap-2.5 pl-2 lg:pl-3 lg:border-l border-[#DCE5D5]">
              <Sliders className="w-3.5 h-3.5 text-[#2E6F40]" />
              <label htmlFor="budget-slider" className="text-xs font-medium text-[#4A5D4A]">
                Job Budget:
              </label>
              <input
                id="budget-slider"
                type="range"
                min={100}
                max={1000}
                step={25}
                value={budget}
                onChange={(e) => onBudgetChange(Number(e.target.value))}
                className="w-28 sm:w-36 accent-[#2E6F40] cursor-pointer"
              />
              <div className="relative">
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-mono text-[#5C6F5C]">
                  $
                </span>
                <input
                  type="number"
                  min={100}
                  max={1000}
                  step={25}
                  value={budget}
                  onChange={(e) => {
                    const v = Math.min(1000, Math.max(100, Number(e.target.value) || 100));
                    onBudgetChange(v);
                  }}
                  className="w-[72px] pl-5 pr-1.5 py-0.5 text-xs font-mono font-semibold text-[#1B3B1B] bg-[#F5F8F2] border border-[#DCE5D5] rounded-md focus:outline-none focus:border-[#2E6F40]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Live Budget KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-0 sm:divide-x divide-[#E6EDE0]">
          <div className="sm:px-3.5 first:sm:pl-0">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6F5C]">
              Total Budget
            </div>
            <div className="text-base font-bold text-[#1B3B1B] mt-0.5">
              <AnimatedCurrency value={budget} compact />
            </div>
          </div>

          <div className="sm:px-3.5">
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6F5C]">
              <span className="w-2 h-2 rounded-full bg-[#2E6F40]" />
              Model Costs
            </div>
            <div className="text-base font-semibold text-[#1B3B1B] mt-0.5">
              <AnimatedCurrency value={modelSpent} compact />
            </div>
          </div>

          <div className="sm:px-3.5">
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6F5C]">
              <span className="w-2 h-2 rounded-full bg-[#4E9A74]" />
              Paid Data
            </div>
            <div className="text-base font-semibold text-[#1B3B1B] mt-0.5">
              <AnimatedCurrency value={dataSpent} compact />
            </div>
          </div>

          <div className="sm:px-3.5">
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6F5C]">
              <span className="w-2 h-2 rounded-full bg-[#D97706]" />
              Reserved
            </div>
            <div
              className={`text-base font-semibold mt-0.5 ${
                reserved > 0 ? 'text-[#B45309]' : 'text-[#738673]'
              }`}
            >
              <AnimatedCurrency value={reserved} compact />
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 sm:pl-4">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6F5C]">
              {isOverBudget ? 'Override Balance' : 'Remaining Available'}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <AnimatedCurrency
                value={remaining}
                compact
                className={`text-base font-bold ${
                  isOverBudget
                    ? 'text-[#B91C1C]'
                    : remaining <= budget * 0.15
                    ? 'text-[#B45309]'
                    : 'text-[#2E6F40]'
                }`}
              />
              {overrideActive && isOverBudget && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FDECEC] text-[#B91C1C] border border-[#F5C2C2]">
                  OVERRIDE
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stacked Budget Progress Bar */}
      <div className="mt-3.5">
        <div className="relative h-3 w-full rounded-full bg-[#EEF3EA] overflow-hidden border border-[#DCE5D5] flex">
          {/* Model Spend */}
          <div
            style={{ width: `${modelPct}%` }}
            className="h-full bg-[#2E6F40] transition-all duration-500 ease-out"
            title={`Model Costs: ${formatCurrency(modelSpent)}`}
          />
          {/* Paid Data Spend (within budget) */}
          <div
            style={{ width: `${dataNormalPct}%` }}
            className="h-full bg-[#52A07A] transition-all duration-500 ease-out"
            title={`Paid Data Costs: ${formatCurrency(dataWithinBudget)}`}
          />
          {/* Reserved In-Flight Hold */}
          <div
            style={{ width: `${reservedPct}%` }}
            className="h-full bg-[#F59E0B] stripe-amber transition-all duration-500 ease-out"
            title={`Reserved Hold: ${formatCurrency(reserved)}`}
          />
          {/* Overrun via Override */}
          {dataOverrun > 0 && (
            <div
              style={{ width: `${overrunPct}%` }}
              className="h-full bg-[#DC2626] stripe-crimson transition-all duration-500 ease-out"
              title={`Authorized Override Overrun: +${formatCurrency(dataOverrun)}`}
            />
          )}
        </div>

        {/* Micro-legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-[11px] text-[#5C6F5C]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-[#2E6F40]" />
              Models{' '}
              <span className="font-mono font-medium text-[#1B3B1B]">
                {Math.round((modelSpent / Math.max(budget, 1)) * 100)}%
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-[#52A07A]" />
              Paid Data{' '}
              <span className="font-mono font-medium text-[#1B3B1B]">
                {Math.round((dataSpent / Math.max(budget, 1)) * 100)}%
              </span>
            </span>
            {reserved > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[#B45309] font-medium">
                <span className="w-2 h-2 rounded-sm bg-[#F59E0B]" />
                Reserved Hold{' '}
                <span className="font-mono">{formatCompactDollar(reserved)}</span>
              </span>
            )}
            {dataOverrun > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[#B91C1C] font-medium">
                <span className="w-2 h-2 rounded-sm bg-[#DC2626]" />
                Over-Budget Override{' '}
                <span className="font-mono">+{formatCompactDollar(dataOverrun)}</span>
              </span>
            )}
          </div>
          <div className="font-mono text-[11px] text-[#4A5D4A]">
            {formatCompactDollar(totalCommitted)} committed / {formatCompactDollar(budget)} cap
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// AUTHORIZE OVERRIDE INLINE MODAL
// ============================================================================

const OverrideModal = ({ isOpen, requestInfo, onCancel, onConfirm }) => {
  const [reason, setReason] = useState('VP Finance approved for Tier-1 supplier');
  const [approver, setApprover] = useState('VP Finance · Policy Tier-1');

  useEffect(() => {
    if (isOpen) {
      setReason('VP Finance approved for Tier-1 supplier');
    }
  }, [isOpen]);

  if (!isOpen || !requestInfo) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#122012]/40 backdrop-blur-[2px] animate-fadeIn">
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-[#DCE5D5] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-[#F5F8F2] border-b border-[#DCE5D5]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] border border-[#FDBA74] flex items-center justify-center">
              <ShieldAlert className="w-4 h-4 text-[#C2410C]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1B3B1B]">Authorize Budget Override</h3>
              <p className="text-[11px] text-[#5C6F5C]">
                Signed exception recorded to immutable audit trail
              </p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-1 rounded-lg text-[#5C6F5C] hover:text-[#1B3B1B] hover:bg-[#E4F0DC] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Request Breakdown */}
          <div className="rounded-xl bg-[#F5F8F2] border border-[#DCE5D5] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6F5C]">Blocked Request</span>
              <span className="font-semibold text-[#1B3B1B]">{requestInfo.source}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6F5C]">Request Amount</span>
              <span className="font-mono font-semibold text-[#1B3B1B]">
                {formatCurrency(requestInfo.amount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1.5 border-t border-[#DCE5D5]">
              <span className="text-[#B91C1C] font-medium">Projected Budget Overrun</span>
              <span className="font-mono font-bold text-[#B91C1C]">
                +{formatCurrency(requestInfo.shortfall)} over cap
              </span>
            </div>
          </div>

          {/* Approver Authority */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4A5D4A] mb-1.5">
              Authorizing Principal
            </label>
            <select
              value={approver}
              onChange={(e) => setApprover(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium text-[#1B3B1B] bg-white border border-[#DCE5D5] rounded-lg focus:outline-none focus:border-[#2E6F40]"
            >
              <option value="VP Finance · Policy Tier-1">VP Finance · Policy Tier-1</option>
              <option value="Head of Procurement · Exception Key">
                Head of Procurement · Exception Key
              </option>
              <option value="On-Call Engineering Lead · Break-Glass">
                On-Call Engineering Lead · Break-Glass
              </option>
            </select>
          </div>

          {/* Justification Reason */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4A5D4A] mb-1.5">
              Override Justification (Logged to Audit)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter business justification..."
              className="w-full px-3 py-2 text-xs text-[#1B3B1B] bg-white border border-[#DCE5D5] rounded-lg focus:outline-none focus:border-[#2E6F40] focus:ring-2 focus:ring-[#E4F0DC]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-[#F9FBF7] border-t border-[#DCE5D5]">
          <button
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-semibold text-[#4A5D4A] hover:text-[#1B3B1B] hover:bg-[#EEF3EA] rounded-lg transition-colors cursor-pointer"
          >
            Keep Declined
          </button>
          <button
            onClick={() => onConfirm(reason.trim() || 'VP Finance approved for Tier-1 supplier', approver)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1B3B1B] hover:bg-[#2E6F40] rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Approve & Execute Provider
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REAL-TIME AUDIT TRAIL BOTTOM PANEL
// ============================================================================

const AuditTrailPanel = ({ auditLog }) => {
  const [selectedId, setSelectedId] = useState(null);
  const [showJson, setShowJson] = useState(false);
  const [filter, setFilter] = useState('ALL');

  // Auto-select latest entry when new entries arrive if JSON inspector is open
  useEffect(() => {
    if (auditLog.length > 0 && (!selectedId || !auditLog.some((e) => e.id === selectedId))) {
      setSelectedId(auditLog[0].id);
    }
  }, [auditLog, selectedId]);

  const filteredLog = useMemo(() => {
    if (filter === 'ALL') return auditLog;
    if (filter === 'APPROVED') return auditLog.filter((e) => e.action === 'APPROVED' || e.action === 'RESERVED' || e.action === 'RECONCILED');
    if (filter === 'DECLINED') return auditLog.filter((e) => e.action === 'DECLINED');
    if (filter === 'OVERRIDE') return auditLog.filter((e) => e.action === 'OVERRIDE');
    return auditLog;
  }, [auditLog, filter]);

  const selectedEntry = useMemo(
    () => auditLog.find((e) => e.id === selectedId) || auditLog[0] || null,
    [auditLog, selectedId]
  );

  return (
    <div className="bg-white rounded-xl border border-[#DCE5D5] shadow-[0_1px_3px_rgba(27,59,27,0.04)] overflow-hidden">
      {/* Audit Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-[#F9FBF7] border-b border-[#DCE5D5]">
        <div className="flex items-center gap-2.5">
          <Activity className="w-4 h-4 text-[#2E6F40]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B3B1B]">
            Real-Time Decision Audit Trail
          </h3>
          <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded-full bg-[#E4F0DC] text-[#1B3B1B]">
            {auditLog.length} {auditLog.length === 1 ? 'event' : 'events'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Filters */}
          <div className="inline-flex items-center bg-[#EEF3EA] p-0.5 rounded-lg border border-[#DCE5D5]">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'APPROVED', label: 'Cleared' },
              { id: 'DECLINED', label: 'Declined' },
              { id: 'OVERRIDE', label: 'Overrides' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-[#1B3B1B] shadow-xs font-semibold'
                    : 'text-[#5C6F5C] hover:text-[#1B3B1B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Raw JSON Toggle */}
          <button
            onClick={() => setShowJson((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              showJson
                ? 'bg-[#1B3B1B] text-white border-[#1B3B1B]'
                : 'bg-white text-[#1B3B1B] border-[#DCE5D5] hover:bg-[#F5F8F2]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            {showJson ? 'Hide Raw JSON' : 'Inspect JSON Payload'}
          </button>
        </div>
      </div>

      {/* Body: Table + Optional Split JSON Drawer */}
      <div className={`grid grid-cols-1 ${showJson ? 'lg:grid-cols-[1.45fr_1fr]' : ''} divide-y lg:divide-y-0 lg:divide-x divide-[#DCE5D5]`}>
        <div className="overflow-x-auto max-h-[275px] overflow-y-auto">
          {filteredLog.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6B7F6B]">
              No budget decisions recorded yet. Trigger an agent or data request above to populate the control ledger.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[#F5F8F2] border-b border-[#DCE5D5]">
                <tr className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6F5C]">
                  <th className="py-2.5 pl-5 pr-3">Timestamp</th>
                  <th className="py-2.5 px-3">Decision ID</th>
                  <th className="py-2.5 px-3">Source / Agent</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-right">Balance After</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EA] text-xs">
                {filteredLog.map((entry) => {
                  const isSelected = selectedEntry?.id === entry.id && showJson;
                  return (
                    <tr
                      key={entry.id}
                      onClick={() => {
                        setSelectedId(entry.id);
                        if (!showJson) setShowJson(true);
                      }}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#E4F0DC]/65'
                          : 'hover:bg-[#F5F8F2]'
                      }`}
                    >
                      <td className="py-2.5 pl-5 pr-3 font-mono text-[11px] text-[#5C6F5C] whitespace-nowrap">
                        {entry.timestamp}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] font-medium text-[#2E6F40] whitespace-nowrap">
                        {entry.id}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#1B3B1B]">
                        <div className="flex flex-col">
                          <span>{entry.source}</span>
                          {entry.note && (
                            <span className="text-[10.5px] font-normal text-[#6B7F6B] truncate max-w-[260px]">
                              {entry.note}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-medium border ${
                            entry.category === 'Model'
                              ? 'bg-[#F5F8F2] text-[#2E6F40] border-[#DCE5D5]'
                              : 'bg-[#EFF6F3] text-[#1D5B47] border-[#CBE3D9]'
                          }`}
                        >
                          {entry.category === 'Model' ? (
                            <Cpu className="w-2.5 h-2.5" />
                          ) : (
                            <Database className="w-2.5 h-2.5" />
                          )}
                          {entry.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-bold tracking-wide border ${
                            ACTION_BADGE_STYLES[entry.action] || ACTION_BADGE_STYLES.APPROVED
                          }`}
                        >
                          {entry.action}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold whitespace-nowrap ${
                          entry.action === 'RECONCILED'
                            ? 'text-[#15803D]'
                            : entry.action === 'DECLINED'
                            ? 'text-[#B91C1C]'
                            : entry.action === 'RESERVED'
                            ? 'text-[#B45309]'
                            : 'text-[#1B3B1B]'
                        }`}
                      >
                        {entry.signedDisplay}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold whitespace-nowrap ${
                          entry.balanceAfter < 0 ? 'text-[#B91C1C]' : 'text-[#1B3B1B]'
                        }`}
                      >
                        {formatCurrency(entry.balanceAfter)}
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#F5F8F2] text-[#4A5D4A] border border-[#E2EBD9]">
                          {entry.latency.toFixed(1)}ms
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Side Raw JSON Payload Viewer */}
        {showJson && (
          <div className="p-3.5 bg-[#F9FBF7]">
            {selectedEntry ? (
              <JsonSyntaxView data={selectedEntry.payload} />
            ) : (
              <div className="h-full min-h-[160px] flex items-center justify-center text-xs text-[#6B7F6B] border border-dashed border-[#DCE5D5] rounded-xl">
                Select any audit row to inspect its API payload.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// PORT ANCHOR SOCKET DOT (MEASURED BY SVG CONNECTOR ENGINE)
// ============================================================================

const PortSocket = ({ portKey, registerPort, side = 'right', tone = 'sage' }) => {
  const posClass =
    side === 'right'
      ? 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2'
      : side === 'left'
      ? 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2'
      : side === 'top'
      ? 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2'
      : 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2';

  const colorClass =
    tone === 'crimson'
      ? 'border-[#DC2626] bg-[#FDECEC]'
      : tone === 'amber'
      ? 'border-[#D97706] bg-[#FEF3C7]'
      : tone === 'green'
      ? 'border-[#2E6F40] bg-[#E4F0DC]'
      : 'border-[#8EB180] bg-white';

  return (
    <span
      ref={(el) => registerPort(portKey, el)}
      className={`hidden lg:block absolute ${posClass} w-3 h-3 rounded-full border-2 ${colorClass} z-20 transition-colors`}
    />
  );
};

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function AntelimenDemo() {
  const [activeTab, setActiveTab] = useState('gate'); // 'gate' | 'parallel' | 'sandbox'
  const [state, setState] = useState(() => createInitialState('gate'));
  const [overrideModal, setOverrideModal] = useState({ open: false, request: null });

  // Authoritative atomic ref for race-free concurrent reservations & sandbox rapid-fire
  const ledgerRef = useRef({
    budget: 500,
    modelSpent: 380,
    dataSpent: 0,
    reserved: 0,
    jobId: 'JOB-8492',
  });

  // Session counter so Reset / Tab Switch cleanly cancels in-flight callbacks
  const sessionRef = useRef(0);

  // Port measurement & SVG connector state
  const stageRef = useRef(null);
  const portElementsRef = useRef({});
  const [portCoords, setPortCoords] = useState({});

  // Animated SVG packets state
  const packetsRef = useRef([]);
  const [renderedPackets, setRenderedPackets] = useState([]);
  const rafRef = useRef(null);

  // Sync ref whenever reset/tab changes
  const syncLedgerRef = useCallback((nextState) => {
    ledgerRef.current = {
      budget: nextState.budget,
      modelSpent: nextState.modelSpent,
      dataSpent: nextState.dataSpent,
      reserved: nextState.reserved,
      jobId: nextState.jobId,
    };
  }, []);

  // Register port DOM nodes
  const registerPort = useCallback((key, el) => {
    if (el) {
      portElementsRef.current[key] = el;
    } else {
      delete portElementsRef.current[key];
    }
  }, []);

  // Measure all active port anchor coordinates relative to stageRef
  const measurePorts = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const stageRect = stageEl.getBoundingClientRect();
    const next = {};
    Object.entries(portElementsRef.current).forEach(([key, el]) => {
      if (!el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      next[key] = {
        x: r.left - stageRect.left + r.width / 2,
        y: r.top - stageRect.top + r.height / 2,
      };
    });
    setPortCoords(next);
  }, []);

  useLayoutEffect(() => {
    measurePorts();
    const raf = requestAnimationFrame(measurePorts);
    const stageEl = stageRef.current;
    if (!stageEl || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measurePorts);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', measurePorts);
      };
    }

    const observer = new ResizeObserver(() => measurePorts());
    observer.observe(stageEl);
    window.addEventListener('resize', measurePorts);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize', measurePorts);
    };
  }, [activeTab, state.s1Phase, state.s2Phase, state.s3LastDeclined, measurePorts]);

  // Helper to compute exact Bezier control points between two port keys
  const getCurvePoints = useCallback(
    (fromKey, toKey, curveStyle = 'horizontal') => {
      const p0 = portCoords[fromKey];
      const p1 = portCoords[toKey];
      if (!p0 || !p1) return null;

      if (curveStyle === 'vertical') {
        return { x0: p0.x, y0: p0.y, cx1: p0.x, cy1: (p0.y + p1.y) / 2, cx2: p1.x, cy2: (p0.y + p1.y) / 2, x1: p1.x, y1: p1.y };
      }

      if (curveStyle === 'returnArc') {
        const arcLift = 58;
        return {
          x0: p0.x,
          y0: p0.y,
          cx1: p0.x - Math.abs(p1.x - p0.x) * 0.35,
          cy1: Math.min(p0.y, p1.y) - arcLift,
          cx2: p1.x + Math.abs(p1.x - p0.x) * 0.35,
          cy2: Math.min(p0.y, p1.y) - arcLift,
          x1: p1.x,
          y1: p1.y,
        };
      }

      const dx = Math.max(40, Math.abs(p1.x - p0.x) * 0.48);
      const dir = p1.x >= p0.x ? 1 : -1;
      return {
        x0: p0.x,
        y0: p0.y,
        cx1: p0.x + dx * dir,
        cy1: p0.y,
        cx2: p1.x - dx * dir,
        cy2: p1.y,
        x1: p1.x,
        y1: p1.y,
      };
    },
    [portCoords]
  );

  // Packet Animation Loop (60fps requestAnimationFrame)
  const ensureAnimLoop = useCallback(() => {
    if (rafRef.current) return;

    const tick = (now) => {
      const active = [];
      const completedCallbacks = [];

      for (const pkt of packetsRef.current) {
        const elapsed = now - pkt.startTime;
        if (elapsed < 0) {
          active.push({ ...pkt, progress: 0, waiting: true });
          continue;
        }
        const progress = Math.min(elapsed / pkt.duration, 1);
        if (progress >= 1) {
          if (pkt.onArrive) completedCallbacks.push(pkt.onArrive);
        } else {
          // Smooth ease-in-out cubic
          const eased =
            progress < 0.5
              ? 4 * progress * progress * progress
              : 1 - Math.pow(-2 * progress + 2, 3) / 2;
          active.push({ ...pkt, progress: eased, waiting: false });
        }
      }

      packetsRef.current = active;
      setRenderedPackets(active.filter((p) => !p.waiting));

      // Fire arrival hooks after updating queue
      for (const cb of completedCallbacks) {
        try {
          cb();
        } catch (err) {
          // Safe guard
        }
      }

      if (packetsRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const spawnPacket = useCallback(
    ({ fromKey, toKey, label, variant = 'neutral', duration = 600, delay = 0, curveStyle = 'horizontal', onArrive }) => {
      const currentSession = sessionRef.current;
      packetsRef.current.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fromKey,
        toKey,
        label,
        variant,
        duration,
        curveStyle,
        startTime: performance.now() + delay,
        onArrive: () => {
          if (sessionRef.current !== currentSession) return;
          if (onArrive) onArrive();
        },
      });
      ensureAnimLoop();
    },
    [ensureAnimLoop]
  );

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Switch scenario / Reset simulation cleanly
  const switchScenario = useCallback(
    (tabId) => {
      sessionRef.current += 1;
      packetsRef.current = [];
      setRenderedPackets([]);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setOverrideModal({ open: false, request: null });
      const fresh = createInitialState(tabId, tabId === 'sandbox' ? 400 : 500);
      syncLedgerRef(fresh);
      setActiveTab(tabId);
      setState(fresh);
    },
    [syncLedgerRef]
  );

  const handleReset = useCallback(() => {
    switchScenario(activeTab);
  }, [activeTab, switchScenario]);

  const handleSandboxBudgetChange = useCallback((newBudget) => {
    ledgerRef.current.budget = newBudget;
    setState((prev) => ({
      ...prev,
      budget: newBudget,
      ledgerMessage: `Shared job cap updated to ${formatCompactDollar(newBudget)}.`,
    }));
  }, []);

  // ============================================================================
  // SCENARIO 1 HANDLERS: BUDGET GATE & AUTHORIZED OVERRIDE
  // ============================================================================

  const triggerScenario1DataRequest = () => {
    if (state.s1Phase !== 'idle') return;
    const currentSession = sessionRef.current;

    setState((prev) => ({
      ...prev,
      s1Phase: 'checking',
      ledgerStatus: 'CHECKING',
      ledgerMessage: 'Inbound $150 Paid Supplier Registry API call — checking shared balance...',
    }));

    spawnPacket({
      fromKey: 's1-data-req',
      toKey: 'ledger-in-main',
      label: '$150',
      variant: 'neutral',
      duration: 620,
      onArrive: () => {
        const lat = randomLatency(2.6, 3.6);
        const now = new Date();
        const decisionId = generateDecisionId();

        setState((prev) => ({
          ...prev,
          ledgerStatus: 'CHECKING',
          ledgerMessage: 'Evaluating $150 request against $120 available → $30 shortfall detected.',
          lastLatency: lat,
        }));

        // Short evaluation pause so viewer sees the ledger gate inspect the request
        setTimeout(() => {
          if (sessionRef.current !== currentSession) return;

          setState((prev) => ({
            ...prev,
            ledgerStatus: 'DECLINED',
            ledgerMessage: 'Blocked before execution: $150 data request exceeds $120 remaining by $30.',
            lastLatency: lat,
          }));

          spawnPacket({
            fromKey: 'ledger-out-decline',
            toKey: 's1-out-decline',
            label: 'Decline · -$30',
            variant: 'declined',
            duration: 540,
            onArrive: () => {
              const auditEntry = {
                id: decisionId,
                timestamp: formatTimestamp(now),
                isoTime: now.toISOString(),
                source: 'Paid Supplier Registry API',
                category: 'Data',
                action: 'DECLINED',
                amount: 150,
                signedDisplay: '$150.00 (Blocked)',
                balanceAfter: 120,
                latency: lat,
                note: 'Declined: $30.00 over shared job budget',
                payload: {
                  event: 'budget.decision.declined',
                  decision_id: decisionId,
                  job_id: 'JOB-8492',
                  workflow: 'supplier_screening',
                  timestamp: now.toISOString(),
                  actor: {
                    source: 'Paid Supplier Registry API',
                    category: 'paid_data',
                    endpoint: 'POST /v2/suppliers/registry-report',
                  },
                  financials: {
                    currency: 'USD',
                    requested_amount: 150.0,
                    job_budget: 500.0,
                    spent_before: 380.0,
                    available_before: 120.0,
                    balance_after: 120.0,
                    shortfall: 30.0,
                  },
                  enforcement: {
                    decision: 'DECLINED',
                    lock_mode: 'atomic_pre_commit',
                    latency_ms: lat,
                    override_eligible: true,
                  },
                },
              };

              setState((prev) => ({
                ...prev,
                s1Phase: 'declined',
                auditLog: [auditEntry, ...prev.auditLog],
              }));
            },
          });
        }, 320);
      },
    });
  };

  const confirmOverride = (reason, approver) => {
    const req = overrideModal.request;
    setOverrideModal({ open: false, request: null });
    if (!req) return;

    const currentSession = sessionRef.current;
    const lat = randomLatency(2.9, 3.8);

    if (activeTab === 'gate') {
      setState((prev) => ({
        ...prev,
        s1Phase: 'overriding',
        ledgerStatus: 'OVERRIDDEN',
        ledgerMessage: `Authorized override signed (${approver}) — routing to Existing Provider...`,
        lastLatency: lat,
      }));

      spawnPacket({
        fromKey: 'ledger-out-approve',
        toKey: 's1-out-approve',
        label: 'Override · $150',
        variant: 'override',
        duration: 650,
        onArrive: () => {
          if (sessionRef.current !== currentSession) return;
          const now = new Date();
          const decisionId = generateDecisionId();

          ledgerRef.current.dataSpent += req.amount;
          const newBalance =
            ledgerRef.current.budget -
            ledgerRef.current.modelSpent -
            ledgerRef.current.dataSpent -
            ledgerRef.current.reserved;

          const auditEntry = {
            id: decisionId,
            timestamp: formatTimestamp(now),
            isoTime: now.toISOString(),
            source: req.source,
            category: 'Data',
            action: 'OVERRIDE',
            amount: req.amount,
            signedDisplay: `-${formatCurrency(req.amount)}`,
            balanceAfter: newBalance,
            latency: lat,
            note: `${approver}: "${reason}"`,
            payload: {
              event: 'budget.decision.override_executed',
              decision_id: decisionId,
              job_id: 'JOB-8492',
              workflow: 'supplier_screening',
              timestamp: now.toISOString(),
              actor: {
                source: req.source,
                category: 'paid_data',
                provider: 'existing_registry_provider',
              },
              authorization: {
                principal: approver,
                reason,
                signed_policy: 'pol_tier1_override_v2',
              },
              financials: {
                currency: 'USD',
                executed_amount: req.amount,
                job_budget: 500.0,
                total_spent_after: 530.0,
                balance_after: newBalance,
                authorized_overrun: Math.abs(newBalance),
              },
              enforcement: {
                decision: 'OVERRIDE',
                latency_ms: lat,
              },
            },
          };

          setState((prev) => ({
            ...prev,
            s1Phase: 'overridden',
            dataSpent: ledgerRef.current.dataSpent,
            overrideActive: true,
            overrideReason: reason,
            ledgerStatus: 'OVERRIDDEN',
            ledgerMessage: `Executed via authorized override. Ledger balance at -$30 (logged to audit).`,
            auditLog: [auditEntry, ...prev.auditLog],
          }));
        },
      });
    } else if (activeTab === 'sandbox') {
      // Sandbox override execution
      setState((prev) => ({
        ...prev,
        ledgerStatus: 'OVERRIDDEN',
        ledgerMessage: `Override approved for ${req.source} (${formatCompactDollar(req.amount)}).`,
        lastLatency: lat,
      }));

      spawnPacket({
        fromKey: 'ledger-out-approve',
        toKey: 's3-out-approve',
        label: `Override · ${formatCompactDollar(req.amount)}`,
        variant: 'override',
        duration: 560,
        onArrive: () => {
          if (sessionRef.current !== currentSession) return;
          const now = new Date();
          const decisionId = generateDecisionId();

          if (req.category === 'Model') {
            ledgerRef.current.modelSpent += req.amount;
          } else {
            ledgerRef.current.dataSpent += req.amount;
          }
          const newBalance =
            ledgerRef.current.budget -
            ledgerRef.current.modelSpent -
            ledgerRef.current.dataSpent -
            ledgerRef.current.reserved;

          const auditEntry = {
            id: decisionId,
            timestamp: formatTimestamp(now),
            isoTime: now.toISOString(),
            source: req.source,
            category: req.category,
            action: 'OVERRIDE',
            amount: req.amount,
            signedDisplay: `-${formatCurrency(req.amount)}`,
            balanceAfter: newBalance,
            latency: lat,
            note: `${approver}: "${reason}"`,
            payload: {
              event: 'budget.decision.override_executed',
              decision_id: decisionId,
              job_id: ledgerRef.current.jobId,
              timestamp: now.toISOString(),
              actor: { source: req.source, category: req.category.toLowerCase() },
              authorization: { principal: approver, reason },
              financials: {
                currency: 'USD',
                executed_amount: req.amount,
                job_budget: ledgerRef.current.budget,
                balance_after: newBalance,
              },
              enforcement: { decision: 'OVERRIDE', latency_ms: lat },
            },
          };

          setState((prev) => ({
            ...prev,
            modelSpent: ledgerRef.current.modelSpent,
            dataSpent: ledgerRef.current.dataSpent,
            overrideActive: newBalance < 0,
            overrideReason: reason,
            s3LastApproved: { source: req.source, amount: req.amount, isOverride: true, time: formatTimestamp(now) },
            s3LastDeclined: null,
            s3ApprovedCount: prev.s3ApprovedCount + 1,
            auditLog: [auditEntry, ...prev.auditLog],
          }));
        },
      });
    }
  };

  // ============================================================================
  // SCENARIO 2 HANDLERS: PARALLEL CONCURRENCY & ACTUAL-COST RECONCILIATION
  // ============================================================================

  const triggerScenario2Parallel = () => {
    if (state.s2Phase !== 'idle') return;
    const currentSession = sessionRef.current;

    setState((prev) => ({
      ...prev,
      s2Phase: 'firing',
      s2AgentAStatus: 'in-flight',
      s2AgentBStatus: 'in-flight',
      ledgerStatus: 'CHECKING',
      ledgerMessage: '2 simultaneous $80 requests detected — acquiring Atomic Reservation Lock...',
    }));

    // Fire BOTH Agent A and Agent B at the EXACT same millisecond!
    spawnPacket({
      fromKey: 's2-agent-a',
      toKey: 'ledger-in-top',
      label: 'Agent A · $80',
      variant: 'reserved',
      duration: 600,
      onArrive: () => {
        if (sessionRef.current !== currentSession) return;
        const nowA = new Date();
        const latA = 2.1;
        const decIdA = generateDecisionId();

        // Atomic reservation of $80 for Agent A
        ledgerRef.current.reserved = 80;
        const balanceAfterA =
          ledgerRef.current.budget -
          ledgerRef.current.modelSpent -
          ledgerRef.current.dataSpent -
          ledgerRef.current.reserved; // $40

        setState((prev) => ({
          ...prev,
          reserved: 80,
          ledgerStatus: 'LOCKED',
          ledgerMessage: 'Atomic Lock: Reserved $80 for Agent A ($40 left). Evaluating queued Agent B...',
          lastLatency: latA,
        }));

        const auditA = {
          id: decIdA,
          timestamp: formatTimestamp(nowA),
          isoTime: nowA.toISOString(),
          source: 'Agent A · Sanctions & PEP',
          category: 'Data',
          action: 'RESERVED',
          amount: 80,
          signedDisplay: '$80.00 (Hold)',
          balanceAfter: balanceAfterA,
          latency: latA,
          note: 'Atomic reservation acquired; $40.00 remains in shared pool',
          payload: {
            event: 'budget.reservation.created',
            decision_id: decIdA,
            job_id: 'JOB-9104',
            workflow: 'multi_agent_due_diligence',
            timestamp: nowA.toISOString(),
            actor: { agent_id: 'agent_a_sanctions', source: 'Agent A · Sanctions & PEP', category: 'paid_data' },
            financials: {
              currency: 'USD',
              reserved_amount: 80.0,
              available_before: 120.0,
              available_after: 40.0,
            },
            concurrency: {
              lock_acquired: true,
              lock_sequence: 1,
              concurrent_batch_size: 2,
              latency_ms: latA,
            },
          },
        };

        setState((prev) => ({
          ...prev,
          auditLog: [auditA, ...prev.auditLog],
        }));

        // Route Agent A to Approved
        spawnPacket({
          fromKey: 'ledger-out-approve',
          toKey: 's2-out-approve',
          label: 'Reserve $80',
          variant: 'approved',
          duration: 540,
          onArrive: () => {
            setState((prev) => ({
              ...prev,
              s2AgentAStatus: 'reserved',
            }));
          },
        });
      },
    });

    spawnPacket({
      fromKey: 's2-agent-b',
      toKey: 'ledger-in-bottom',
      label: 'Agent B · $80',
      variant: 'reserved',
      duration: 600,
      onArrive: () => {
        // Serialized behind Agent A by the atomic lock (~240ms visual beat so viewer clearly sees A lock then B fail)
        setTimeout(() => {
          if (sessionRef.current !== currentSession) return;
          const nowB = new Date();
          const latB = 2.6;
          const decIdB = generateDecisionId();

          const auditB = {
            id: decIdB,
            timestamp: formatTimestamp(nowB),
            isoTime: nowB.toISOString(),
            source: 'Agent B · Ownership Graph',
            category: 'Data',
            action: 'DECLINED',
            amount: 80,
            signedDisplay: '$80.00 (Blocked)',
            balanceAfter: 40,
            latency: latB,
            note: 'Atomic lock prevented double-spend: $80 request > $40 remaining',
            payload: {
              event: 'budget.decision.declined',
              decision_id: decIdB,
              job_id: 'JOB-9104',
              workflow: 'multi_agent_due_diligence',
              timestamp: nowB.toISOString(),
              actor: { agent_id: 'agent_b_ownership', source: 'Agent B · Ownership Graph', category: 'paid_data' },
              financials: {
                currency: 'USD',
                requested_amount: 80.0,
                available_after_lock: 40.0,
                shortfall: 40.0,
                balance_after: 40.0,
              },
              concurrency: {
                lock_sequence: 2,
                prevented_race_overrun: true,
                latency_ms: latB,
              },
            },
          };

          setState((prev) => ({
            ...prev,
            ledgerStatus: 'RESERVED',
            ledgerMessage: 'Accept A: reserve $80 ($40 remains) · Declined B ($80 request, $40 left).',
            lastLatency: latB,
            auditLog: [auditB, ...prev.auditLog],
          }));

          spawnPacket({
            fromKey: 'ledger-out-decline',
            toKey: 's2-out-decline',
            label: 'Decline · $40 left',
            variant: 'declined',
            duration: 540,
            onArrive: () => {
              setState((prev) => ({
                ...prev,
                s2Phase: 'resolved',
                s2AgentBStatus: 'declined',
              }));
            },
          });
        }, 260);
      },
    });
  };

  const triggerScenario2Reconcile = () => {
    if (state.s2Phase !== 'resolved') return;
    const currentSession = sessionRef.current;

    setState((prev) => ({
      ...prev,
      s2Phase: 'reconciling',
      ledgerStatus: 'CHECKING',
      ledgerMessage: 'Agent A completed ($65 actual vs $80 reserved) — releasing $15 back to shared ledger...',
    }));

    // Return pulse flowing from Approved Provider BACK into the Antelimen Ledger
    spawnPacket({
      fromKey: 's2-out-approve',
      toKey: 'ledger-out-approve',
      label: 'Release +$15',
      variant: 'reconcile',
      duration: 680,
      curveStyle: 'returnArc',
      onArrive: () => {
        if (sessionRef.current !== currentSession) return;
        const now = new Date();
        const lat = randomLatency(1.9, 2.7);
        const decId = generateDecisionId();

        ledgerRef.current.reserved = 0;
        ledgerRef.current.dataSpent = 65;
        const balanceAfter =
          ledgerRef.current.budget -
          ledgerRef.current.modelSpent -
          ledgerRef.current.dataSpent -
          ledgerRef.current.reserved; // $55

        const auditRec = {
          id: decId,
          timestamp: formatTimestamp(now),
          isoTime: now.toISOString(),
          source: 'Agent A · Actual-Cost Settlement',
          category: 'Data',
          action: 'RECONCILED',
          amount: 65,
          signedDisplay: '+$15.00 Released',
          balanceAfter,
          latency: lat,
          note: 'Settled $65.00 actual cost against $80.00 hold; $15.00 returned',
          payload: {
            event: 'budget.reservation.reconciled',
            decision_id: decId,
            job_id: 'JOB-9104',
            workflow: 'multi_agent_due_diligence',
            timestamp: now.toISOString(),
            actor: { agent_id: 'agent_a_sanctions', source: 'Agent A · Sanctions & PEP', category: 'paid_data' },
            reconciliation: {
              currency: 'USD',
              original_reservation: 80.0,
              actual_metered_cost: 65.0,
              released_to_pool: 15.0,
              available_before: 40.0,
              available_after: 55.0,
            },
            enforcement: {
              decision: 'RECONCILED',
              latency_ms: lat,
            },
          },
        };

        setState((prev) => ({
          ...prev,
          reserved: 0,
          dataSpent: 65,
          s2Phase: 'reconciled',
          s2AgentAStatus: 'reconciled',
          ledgerStatus: 'RECONCILED',
          ledgerMessage: 'Reconciled Agent A ($65 actual). $15 returned — Shared balance restored from $40 → $55.',
          lastLatency: lat,
          auditLog: [auditRec, ...prev.auditLog],
        }));
      },
    });
  };

  // ============================================================================
  // SCENARIO 3 HANDLERS: LIVE SANDBOX
  // ============================================================================

  const fireSandboxRequest = ({ source, category, amount, fromKey, delay = 0 }) => {
    const currentSession = sessionRef.current;

    spawnPacket({
      fromKey,
      toKey: 'ledger-in-main',
      label: `${formatCompactDollar(amount)}`,
      variant: category === 'Model' ? 'neutral' : 'reserved',
      duration: 520,
      delay,
      onArrive: () => {
        if (sessionRef.current !== currentSession) return;
        const now = new Date();
        const lat = randomLatency(2.0, 3.8);
        const decId = generateDecisionId();

        // Atomic check against authoritative ledgerRef
        const avail =
          ledgerRef.current.budget -
          ledgerRef.current.modelSpent -
          ledgerRef.current.dataSpent -
          ledgerRef.current.reserved;

        if (amount <= avail) {
          // Reserve & settle
          if (category === 'Model') {
            ledgerRef.current.modelSpent += amount;
          } else {
            ledgerRef.current.dataSpent += amount;
          }
          const newBalance =
            ledgerRef.current.budget -
            ledgerRef.current.modelSpent -
            ledgerRef.current.dataSpent -
            ledgerRef.current.reserved;

          const auditEntry = {
            id: decId,
            timestamp: formatTimestamp(now),
            isoTime: now.toISOString(),
            source,
            category,
            action: 'APPROVED',
            amount,
            signedDisplay: `-${formatCurrency(amount)}`,
            balanceAfter: newBalance,
            latency: lat,
            note: `Cleared against shared job cap (${formatCompactDollar(newBalance)} left)`,
            payload: {
              event: 'budget.decision.approved',
              decision_id: decId,
              job_id: 'JOB-7721',
              workflow: 'custom_screening_sandbox',
              timestamp: now.toISOString(),
              actor: { source, category: category === 'Model' ? 'model_api' : 'paid_data' },
              financials: {
                currency: 'USD',
                committed_amount: amount,
                job_budget: ledgerRef.current.budget,
                balance_after: newBalance,
              },
              enforcement: { decision: 'APPROVED', lock_mode: 'atomic_reservation', latency_ms: lat },
            },
          };

          setState((prev) => ({
            ...prev,
            modelSpent: ledgerRef.current.modelSpent,
            dataSpent: ledgerRef.current.dataSpent,
            ledgerStatus: 'APPROVED',
            ledgerMessage: `Approved ${source} (${formatCompactDollar(amount)}) — ${formatCompactDollar(newBalance)} remaining.`,
            lastLatency: lat,
            auditLog: [auditEntry, ...prev.auditLog],
          }));

          spawnPacket({
            fromKey: 'ledger-out-approve',
            toKey: 's3-out-approve',
            label: `OK · ${formatCompactDollar(amount)}`,
            variant: 'approved',
            duration: 460,
            onArrive: () => {
              setState((prev) => ({
                ...prev,
                s3ApprovedCount: prev.s3ApprovedCount + 1,
                s3LastApproved: {
                  source,
                  amount,
                  category,
                  isOverride: false,
                  time: formatTimestamp(now),
                },
              }));
            },
          });
        } else {
          // Blocked! Exceeds remaining shared budget
          const shortfall = Math.max(0, amount - Math.max(0, avail));
          const auditEntry = {
            id: decId,
            timestamp: formatTimestamp(now),
            isoTime: now.toISOString(),
            source,
            category,
            action: 'DECLINED',
            amount,
            signedDisplay: `${formatCurrency(amount)} (Blocked)`,
            balanceAfter: avail,
            latency: lat,
            note: `Declined: exceeds remaining balance (${formatCompactDollar(avail)}) by ${formatCompactDollar(shortfall)}`,
            payload: {
              event: 'budget.decision.declined',
              decision_id: decId,
              job_id: 'JOB-7721',
              workflow: 'custom_screening_sandbox',
              timestamp: now.toISOString(),
              actor: { source, category: category === 'Model' ? 'model_api' : 'paid_data' },
              financials: {
                currency: 'USD',
                requested_amount: amount,
                available_before: avail,
                shortfall,
                balance_after: avail,
              },
              enforcement: { decision: 'DECLINED', lock_mode: 'atomic_reservation', latency_ms: lat },
            },
          };

          setState((prev) => ({
            ...prev,
            ledgerStatus: 'DECLINED',
            ledgerMessage: `Declined ${source} (${formatCompactDollar(amount)}) — exceeds ${formatCompactDollar(avail)} left.`,
            lastLatency: lat,
            auditLog: [auditEntry, ...prev.auditLog],
          }));

          spawnPacket({
            fromKey: 'ledger-out-decline',
            toKey: 's3-out-decline',
            label: `Blocked · -${formatCompactDollar(shortfall)}`,
            variant: 'declined',
            duration: 460,
            onArrive: () => {
              setState((prev) => ({
                ...prev,
                s3DeclinedCount: prev.s3DeclinedCount + 1,
                s3LastDeclined: {
                  source,
                  category,
                  amount,
                  shortfall,
                  availAtBlock: avail,
                  time: formatTimestamp(now),
                },
              }));
            },
          });
        }
      },
    });
  };

  const handleSandboxGpt4o = () =>
    fireSandboxRequest({
      source: 'LLM Call · GPT-4o',
      category: 'Model',
      amount: randomInt(25, 60),
      fromKey: 's3-btn-gpt',
    });

  const handleSandboxClaude = () =>
    fireSandboxRequest({
      source: 'LLM Call · Claude 3.5 Sonnet',
      category: 'Model',
      amount: randomInt(15, 40),
      fromKey: 's3-btn-claude',
    });

  const handleSandboxCreditCheck = () =>
    fireSandboxRequest({
      source: 'Paid Data API · Credit Check',
      category: 'Data',
      amount: 120,
      fromKey: 's3-btn-data',
    });

  const handleSandboxParallel = () => {
    setState((prev) => ({
      ...prev,
      ledgerStatus: 'LOCKED',
      ledgerMessage: '2x Parallel Agents ($80 each) in flight — atomic reservation lock engaged...',
    }));
    // Both depart simultaneously (Agent 2 gets tiny 45ms stagger purely so both pills are visibly distinct on wire)
    fireSandboxRequest({
      source: 'Parallel Agent 1 · Deep Registry',
      category: 'Data',
      amount: 80,
      fromKey: 's3-btn-parallel',
      delay: 0,
    });
    fireSandboxRequest({
      source: 'Parallel Agent 2 · Risk Graph',
      category: 'Data',
      amount: 80,
      fromKey: 's3-btn-parallel',
      delay: 70,
    });
  };

  // ============================================================================
  // STATIC + ACTIVE CONNECTOR DEFINITIONS PER SCENARIO
  // ============================================================================

  const staticPaths = useMemo(() => {
    if (activeTab === 'gate') {
      return [
        {
          id: 's1-incurred-down',
          from: 's1-incurred',
          to: 'ledger-in-top-vert',
          style: 'vertical',
          stroke: '#2E6F40',
          dashed: false,
          active: true,
        },
        {
          id: 's1-req-in',
          from: 's1-data-req',
          to: 'ledger-in-main',
          style: 'horizontal',
          stroke: state.s1Phase === 'idle' ? '#95B58B' : '#2E6F40',
          dashed: false,
          active: state.s1Phase !== 'idle',
        },
        {
          id: 's1-override-out',
          from: 'ledger-out-approve',
          to: 's1-out-approve',
          style: 'horizontal',
          stroke: state.s1Phase === 'overridden' || state.s1Phase === 'overriding' ? '#2E6F40' : '#B7CBB0',
          dashed: true,
          active: state.s1Phase === 'overridden' || state.s1Phase === 'overriding',
          label: 'Override',
        },
        {
          id: 's1-decline-out',
          from: 'ledger-out-decline',
          to: 's1-out-decline',
          style: 'horizontal',
          stroke: state.s1Phase === 'declined' ? '#DC2626' : '#E2C5C5',
          dashed: false,
          active: state.s1Phase === 'declined',
        },
      ];
    }

    if (activeTab === 'parallel') {
      const paths = [
        {
          id: 's2-a-in',
          from: 's2-agent-a',
          to: 'ledger-in-top',
          style: 'horizontal',
          stroke: state.s2Phase !== 'idle' ? '#2E6F40' : '#95B58B',
          dashed: false,
          active: state.s2Phase !== 'idle',
        },
        {
          id: 's2-b-in',
          from: 's2-agent-b',
          to: 'ledger-in-bottom',
          style: 'horizontal',
          stroke: state.s2Phase !== 'idle' ? '#2E6F40' : '#95B58B',
          dashed: false,
          active: state.s2Phase !== 'idle',
        },
        {
          id: 's2-approve-out',
          from: 'ledger-out-approve',
          to: 's2-out-approve',
          style: 'horizontal',
          stroke: state.s2AgentAStatus === 'reserved' || state.s2AgentAStatus === 'reconciled' ? '#2E6F40' : '#B7CBB0',
          dashed: false,
          active: state.s2AgentAStatus === 'reserved' || state.s2AgentAStatus === 'reconciled',
        },
        {
          id: 's2-decline-out',
          from: 'ledger-out-decline',
          to: 's2-out-decline',
          style: 'horizontal',
          stroke: state.s2AgentBStatus === 'declined' ? '#DC2626' : '#E2C5C5',
          dashed: false,
          active: state.s2AgentBStatus === 'declined',
        },
      ];

      if (state.s2Phase === 'reconciling' || state.s2Phase === 'reconciled') {
        paths.push({
          id: 's2-reconcile-return',
          from: 's2-out-approve',
          to: 'ledger-out-approve',
          style: 'returnArc',
          stroke: '#16A34A',
          dashed: true,
          active: true,
          label: '+$15 Released',
        });
      }
      return paths;
    }

    // Scenario 3: Sandbox
    return [
      { id: 's3-gpt', from: 's3-btn-gpt', to: 'ledger-in-main', style: 'horizontal', stroke: '#A8C29F', dashed: false, active: false },
      { id: 's3-claude', from: 's3-btn-claude', to: 'ledger-in-main', style: 'horizontal', stroke: '#A8C29F', dashed: false, active: false },
      { id: 's3-data', from: 's3-btn-data', to: 'ledger-in-main', style: 'horizontal', stroke: '#A8C29F', dashed: false, active: false },
      { id: 's3-par', from: 's3-btn-parallel', to: 'ledger-in-main', style: 'horizontal', stroke: '#A8C29F', dashed: false, active: false },
      {
        id: 's3-out-ok',
        from: 'ledger-out-approve',
        to: 's3-out-approve',
        style: 'horizontal',
        stroke: state.s3ApprovedCount > 0 ? '#2E6F40' : '#B7CBB0',
        dashed: false,
        active: state.s3ApprovedCount > 0,
      },
      {
        id: 's3-out-no',
        from: 'ledger-out-decline',
        to: 's3-out-decline',
        style: 'horizontal',
        stroke: state.s3DeclinedCount > 0 ? '#DC2626' : '#E2C5C5',
        dashed: false,
        active: state.s3DeclinedCount > 0,
      },
    ];
  }, [activeTab, state]);

  // Derived balances for Center Ledger Card
  const totalSpent = state.modelSpent + state.dataSpent;
  const remainingAvailable = state.budget - totalSpent - state.reserved;
  const ledgerBadgeStyle = LEDGER_STATUS_STYLES[state.ledgerStatus] || LEDGER_STATUS_STYLES.READY;

  return (
    <div className="min-h-screen bg-[#F5F8F2] text-[#1B3B1B] font-sans selection:bg-[#D7E8CD] selection:text-[#1B3B1B] flex flex-col">
      {/* Embedded Google Fonts & Custom FinTech Micro-Animations */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');

        body, .font-sans {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .font-mono {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        @keyframes dashFlow {
          to {
            stroke-dashoffset: -24;
          }
        }
        .animate-dash-flow {
          animation: dashFlow 0.9s linear infinite;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.98); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.16s ease-out forwards;
        }
        .stripe-amber {
          background-image: linear-gradient(
            45deg,
            rgba(255, 255, 255, 0.28) 25%,
            transparent 25%,
            transparent 50%,
            rgba(255, 255, 255, 0.28) 50%,
            rgba(255, 255, 255, 0.28) 75%,
            transparent 75%,
            transparent
          );
          background-size: 14px 14px;
        }
        .stripe-crimson {
          background-image: linear-gradient(
            45deg,
            rgba(255, 255, 255, 0.22) 25%,
            transparent 25%,
            transparent 50%,
            rgba(255, 255, 255, 0.22) 50%,
            rgba(255, 255, 255, 0.22) 75%,
            transparent 75%,
            transparent
          );
          background-size: 14px 14px;
        }
        .custom-dark-scroll::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-dark-scroll::-webkit-scrollbar-track {
          background: #132215;
        }
        .custom-dark-scroll::-webkit-scrollbar-thumb {
          background: #2E4F33;
          border-radius: 9999px;
        }
      `}</style>

      {/* ==================================================================== */}
      {/* 1. TOP NAVIGATION BAR                                                */}
      {/* ==================================================================== */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#DCE5D5]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Official Antelimen Brand Mark + Subtle Demo Pill */}
          <div className="flex items-center gap-3.5">
            <AntelimenLogo className="h-8 sm:h-9 w-auto" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E4F0DC] text-[#1B3B1B] border border-[#C6DDB8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2E6F40] animate-pulse" />
              Interactive Control Layer Demo
            </span>
          </div>

          {/* Center: Scenario Switcher Tabs */}
          <nav
            aria-label="Demo Scenarios"
            className="flex items-center p-1 bg-[#EEF3EA] rounded-xl border border-[#DCE5D5] overflow-x-auto max-w-full"
          >
            {[
              { id: 'gate', num: '01', label: 'Budget Gate & Override', icon: ShieldAlert },
              { id: 'parallel', num: '02', label: 'Parallel Concurrency', icon: Lock },
              { id: 'sandbox', num: '03', label: 'Live Sandbox', icon: Sliders },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => switchScenario(tab.id)}
                  className={`flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#1B3B1B] shadow-[0_1px_3px_rgba(27,59,27,0.1)] ring-1 ring-[#DCE5D5]'
                      : 'text-[#4E634E] hover:text-[#1B3B1B]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#2E6F40]' : 'text-[#6E856E]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Reset Simulation Button */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1B3B1B] bg-white hover:bg-[#F5F8F2] border border-[#DCE5D5] hover:border-[#B8D4A8] shadow-[0_1px_2px_rgba(27,59,27,0.03)] transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#2E6F40]" />
              Reset Simulation
            </button>
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* MAIN EXECUTIVE DASHBOARD CANVAS                                      */}
      {/* ==================================================================== */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col gap-4">
        {/* 2. ALWAYS-VISIBLE LIVE JOB BUDGET HEADER BAR */}
        <BudgetHeaderBar
          state={state}
          activeTab={activeTab}
          onBudgetChange={handleSandboxBudgetChange}
        />

        {/* 3. CENTERPIECE: ANIMATED VISUAL FLOW DIAGRAM */}
        <section className="bg-white rounded-2xl border border-[#DCE5D5] shadow-[0_2px_8px_rgba(27,59,27,0.04)] overflow-hidden">
          {/* Scenario Micro-Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-[#F9FBF7] border-b border-[#E6EDE0]">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2E6F40]">
                {activeTab === 'gate'
                  ? 'Scenario 1 · Pre-Commit Budget Gate'
                  : activeTab === 'parallel'
                  ? 'Scenario 2 · Atomic Parallel Reservation'
                  : 'Scenario 3 · Custom Job Budget Simulator'}
              </span>
              <span className="hidden md:inline text-[#C3D3BC]">•</span>
              <span className="hidden md:inline text-xs text-[#556955]">
                {activeTab === 'gate'
                  ? 'Check model and paid data spending against one shared job budget before execution.'
                  : activeTab === 'parallel'
                  ? 'Two agents request spend simultaneously; atomic reservation locks prevent double-spend.'
                  : 'Adjust the shared cap and fire mixed LLM & paid data calls through the live control layer.'}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#4A5D4A]">
              <Clock className="w-3.5 h-3.5 text-[#2E6F40]" />
              <span>
                Decision SLA:{' '}
                <strong className="text-[#1B3B1B]">
                  {state.lastLatency ? `${state.lastLatency.toFixed(1)}ms` : '< 4.0ms'}
                </strong>
              </span>
            </div>
          </div>

          {/* Interactive Flow Stage */}
          <div
            ref={stageRef}
            className="relative px-4 sm:px-7 py-6 sm:py-8 bg-[radial-gradient(#DCE5D5_1px,transparent_1px)] [background-size:22px_22px] bg-[#FAFDF8]"
          >
            {/* SVG CONNECTOR & ANIMATED PULSE OVERLAY (DESKTOP) */}
            <svg
              className="pointer-events-none hidden lg:block absolute inset-0 w-full h-full z-10 overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <filter id="packetGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Static / Active Wire Paths */}
              {staticPaths.map((item) => {
                const pts = getCurvePoints(item.from, item.to, item.style);
                if (!pts) return null;
                const d = `M ${pts.x0} ${pts.y0} C ${pts.cx1} ${pts.cy1}, ${pts.cx2} ${pts.cy2}, ${pts.x1} ${pts.y1}`;
                const mid = evalCubicBezier(
                  0.5,
                  pts.x0,
                  pts.y0,
                  pts.cx1,
                  pts.cy1,
                  pts.cx2,
                  pts.cy2,
                  pts.x1,
                  pts.y1
                );

                return (
                  <g key={item.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={item.stroke}
                      strokeWidth={item.active ? 2.6 : 2}
                      strokeDasharray={item.dashed ? '6 5' : undefined}
                      strokeLinecap="round"
                      className={item.active && item.dashed ? 'animate-dash-flow' : 'transition-colors duration-300'}
                      opacity={item.active ? 0.95 : 0.65}
                    />
                    {/* Directional subtle arrow tip at destination */}
                    {item.style === 'vertical' && (
                      <polygon
                        points={`${pts.x1},${pts.y1 - 2} ${pts.x1 - 5},${pts.y1 - 10} ${pts.x1 + 5},${pts.y1 - 10}`}
                        fill={item.stroke}
                      />
                    )}
                    {item.label && (
                      <g transform={`translate(${mid.x}, ${mid.y - (item.style === 'returnArc' ? 10 : 12)})`}>
                        <rect
                          x="-40"
                          y="-10"
                          width="80"
                          height="18"
                          rx="9"
                          fill="#FFFFFF"
                          stroke={item.active ? item.stroke : '#DCE5D5'}
                          strokeWidth="1"
                        />
                        <text
                          textAnchor="middle"
                          y="2.5"
                          fontSize="10"
                          fontWeight="600"
                          fill={item.active ? item.stroke : '#5C6F5C'}
                          fontFamily="'Inter', sans-serif"
                        >
                          {item.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Animated Moving Data Packets */}
              {renderedPackets.map((pkt) => {
                const pts = getCurvePoints(pkt.fromKey, pkt.toKey, pkt.curveStyle);
                if (!pts) return null;
                const pos = evalCubicBezier(
                  pkt.progress,
                  pts.x0,
                  pts.y0,
                  pts.cx1,
                  pts.cy1,
                  pts.cx2,
                  pts.cy2,
                  pts.x1,
                  pts.y1
                );

                const palette =
                  pkt.variant === 'declined'
                    ? { bg: '#B91C1C', stroke: '#FCA5A5', dot: '#DC2626' }
                    : pkt.variant === 'override'
                    ? { bg: '#C2410C', stroke: '#FDBA74', dot: '#EA580C' }
                    : pkt.variant === 'reserved'
                    ? { bg: '#B45309', stroke: '#FDE68A', dot: '#D97706' }
                    : pkt.variant === 'reconcile'
                    ? { bg: '#15803D', stroke: '#86EFAC', dot: '#16A34A' }
                    : { bg: '#1B3B1B', stroke: '#86EFAC', dot: '#2E6F40' };

                const pillWidth = Math.max(58, pkt.label.length * 7.2 + 18);

                return (
                  <g key={pkt.id} transform={`translate(${pos.x}, ${pos.y})`} filter="url(#packetGlow)">
                    <circle r="7" fill={palette.dot} opacity="0.28" />
                    <rect
                      x={-pillWidth / 2}
                      y="-13"
                      width={pillWidth}
                      height="26"
                      rx="13"
                      fill={palette.bg}
                      stroke={palette.stroke}
                      strokeWidth="1.5"
                    />
                    <text
                      textAnchor="middle"
                      y="4"
                      fill="#FFFFFF"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="'JetBrains Mono', monospace"
                    >
                      {pkt.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* 3-COLUMN HORIZONTAL FLOW LAYOUT */}
            <div className="relative z-20 grid grid-cols-1 lg:grid-cols-[1fr_1.22fr_1fr] gap-6 lg:gap-16 items-center">
              {/* ============================================================ */}
              {/* LEFT COLUMN: INCOMING REQUESTS                               */}
              {/* ============================================================ */}
              <div className="flex flex-col gap-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#556955] px-1">
                  {activeTab === 'gate'
                    ? 'Incoming Agent Request'
                    : activeTab === 'parallel'
                    ? 'Two Requests Arrive Together'
                    : 'Trigger Live Spend Requests'}
                </div>

                {/* SCENARIO 1 LEFT CARD */}
                {activeTab === 'gate' && (
                  <div className="relative bg-white rounded-2xl border-2 border-[#DCE5D5] hover:border-[#B8D4A8] p-5 shadow-sm transition-all">
                    <PortSocket portKey="s1-data-req" registerPort={registerPort} side="right" tone="green" />
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#2E6F40] bg-[#E4F0DC] px-2.5 py-1 rounded-md">
                        <Database className="w-3 h-3" />
                        Data Request
                      </span>
                      <span className="text-[11px] font-mono text-[#5C6F5C]">POST /registry-api</span>
                    </div>

                    <h4 className="text-sm font-bold text-[#1B3B1B]">Paid Supplier Registry API</h4>
                    <p className="text-xs text-[#556955] mt-1 leading-relaxed">
                      Beneficial ownership & compliance dossier required by screening agent.
                    </p>

                    <div className="mt-4 pt-3.5 border-t border-[#EEF3EA] flex items-baseline justify-between">
                      <span className="text-xs font-medium text-[#5C6F5C]">Commit Cost</span>
                      <span className="font-mono text-2xl font-extrabold text-[#1B3B1B]">$150</span>
                    </div>

                    <button
                      onClick={triggerScenario1DataRequest}
                      disabled={state.s1Phase !== 'idle'}
                      className={`mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                        state.s1Phase === 'idle'
                          ? 'bg-[#1B3B1B] hover:bg-[#2E6F40] text-white shadow-sm cursor-pointer'
                          : 'bg-[#EEF3EA] text-[#6B7F6B] cursor-not-allowed'
                      }`}
                    >
                      {state.s1Phase === 'idle' ? (
                        <>
                          <span>Send Data Request ($150)</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      ) : state.s1Phase === 'checking' ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Evaluating Budget Gate...</span>
                        </>
                      ) : state.s1Phase === 'declined' ? (
                        <>
                          <XCircle className="w-4 h-4 text-[#B91C1C]" />
                          <span>Blocked by Antelimen Gate</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#2E6F40]" />
                          <span>Executed via Override</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* SCENARIO 2 LEFT CARDS */}
                {activeTab === 'parallel' && (
                  <div className="flex flex-col gap-3.5">
                    {/* Agent A */}
                    <div
                      className={`relative bg-white rounded-xl border-2 p-4 shadow-xs transition-all ${
                        state.s2AgentAStatus === 'reserved' || state.s2AgentAStatus === 'reconciled'
                          ? 'border-[#2E6F40] bg-[#FAFDF8]'
                          : 'border-[#DCE5D5]'
                      }`}
                    >
                      <PortSocket portKey="s2-agent-a" registerPort={registerPort} side="right" tone="amber" />
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#1B3B1B]">Agent A</span>
                            <span className="text-[10.5px] font-medium px-2 py-0.5 rounded bg-[#F5F8F2] text-[#4A5D4A] border border-[#DCE5D5]">
                              Sanctions & PEP
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5C6F5C] mt-1">
                            Concurrent paid screening check
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] uppercase font-semibold text-[#5C6F5C]">Requests</div>
                          <div className="font-mono text-xl font-extrabold text-[#1B3B1B]">$80</div>
                        </div>
                      </div>
                    </div>

                    {/* Agent B */}
                    <div
                      className={`relative bg-white rounded-xl border-2 p-4 shadow-xs transition-all ${
                        state.s2AgentBStatus === 'declined'
                          ? 'border-[#F5C2C2] bg-[#FFFBFB]'
                          : 'border-[#DCE5D5]'
                      }`}
                    >
                      <PortSocket portKey="s2-agent-b" registerPort={registerPort} side="right" tone="amber" />
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#1B3B1B]">Agent B</span>
                            <span className="text-[10.5px] font-medium px-2 py-0.5 rounded bg-[#F5F8F2] text-[#4A5D4A] border border-[#DCE5D5]">
                              Ownership Graph
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5C6F5C] mt-1">
                            Concurrent corporate registry call
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] uppercase font-semibold text-[#5C6F5C]">Requests</div>
                          <div className="font-mono text-xl font-extrabold text-[#1B3B1B]">$80</div>
                        </div>
                      </div>
                    </div>

                    {/* Prominent Single Trigger Button */}
                    <button
                      onClick={triggerScenario2Parallel}
                      disabled={state.s2Phase !== 'idle'}
                      className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                        state.s2Phase === 'idle'
                          ? 'bg-[#1B3B1B] hover:bg-[#2E6F40] text-white shadow-sm cursor-pointer'
                          : 'bg-[#EEF3EA] text-[#6B7F6B] cursor-not-allowed'
                      }`}
                    >
                      <Zap className="w-4 h-4 text-[#86EFAC]" />
                      <span>
                        {state.s2Phase === 'idle'
                          ? 'Fire Both Agents Simultaneously'
                          : state.s2Phase === 'firing'
                          ? 'Executing Atomic Lock...'
                          : state.s2Phase === 'resolved'
                          ? 'Lock Serialized · Ready to Reconcile'
                          : 'Reconciliation Complete'}
                      </span>
                    </button>
                  </div>
                )}

                {/* SCENARIO 3 LEFT QUICK-FIRE BUTTONS */}
                {activeTab === 'sandbox' && (
                  <div className="flex flex-col gap-2.5">
                    {[
                      {
                        key: 's3-btn-gpt',
                        title: 'LLM Call: GPT-4o',
                        sub: 'Supplier synthesis & risk scoring',
                        cost: '~$25–$60',
                        type: 'Model',
                        icon: Cpu,
                        onClick: handleSandboxGpt4o,
                      },
                      {
                        key: 's3-btn-claude',
                        title: 'LLM Call: Claude 3.5',
                        sub: 'Contract & ESG filing extraction',
                        cost: '~$15–$40',
                        type: 'Model',
                        icon: Sparkles,
                        onClick: handleSandboxClaude,
                      },
                      {
                        key: 's3-btn-data',
                        title: 'Paid Data API: Credit Check',
                        sub: 'External financial bureau report',
                        cost: '$120',
                        type: 'Data',
                        icon: Database,
                        onClick: handleSandboxCreditCheck,
                      },
                      {
                        key: 's3-btn-parallel',
                        title: 'Fire 2x Parallel Agents',
                        sub: 'Simultaneous atomic lock race test',
                        cost: '$80 each',
                        type: 'Parallel',
                        icon: Zap,
                        onClick: handleSandboxParallel,
                      },
                    ].map((btn) => {
                      const Icon = btn.icon;
                      return (
                        <button
                          key={btn.key}
                          onClick={btn.onClick}
                          className="group relative w-full text-left bg-white hover:bg-[#FAFDF8] rounded-xl border border-[#DCE5D5] hover:border-[#2E6F40] px-4 py-3 shadow-xs hover:shadow-sm transition-all cursor-pointer active:scale-[0.99]"
                        >
                          <PortSocket portKey={btn.key} registerPort={registerPort} side="right" tone="green" />
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                  btn.type === 'Parallel'
                                    ? 'bg-[#FEF3C7] text-[#B45309] group-hover:bg-[#FDE68A]'
                                    : btn.type === 'Data'
                                    ? 'bg-[#E4F0DC] text-[#1D5B47] group-hover:bg-[#D7E8CD]'
                                    : 'bg-[#F5F8F2] text-[#2E6F40] group-hover:bg-[#E4F0DC]'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#1B3B1B] truncate">
                                  {btn.title}
                                </div>
                                <div className="text-[11px] text-[#5C6F5C] truncate">{btn.sub}</div>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold px-2 py-1 rounded-md bg-[#F5F8F2] text-[#1B3B1B] border border-[#DCE5D5] group-hover:border-[#2E6F40] shrink-0">
                              {btn.cost}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ============================================================ */}
              {/* CENTER COLUMN: ANTELIMEN SHARED JOB LEDGER (PROMINENT SAGE)  */}
              {/* ============================================================ */}
              <div className="flex flex-col items-center gap-5">
                {/* Slide 2 Faithful "Model Costs Already Incurred" Top Box (Scenario 1) */}
                {activeTab === 'gate' && (
                  <div className="relative w-full bg-[#E9F2E2] rounded-xl border border-[#C6DDB8] px-4 py-3 text-center">
                    <PortSocket portKey="s1-incurred" registerPort={registerPort} side="bottom" tone="green" />
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#2E6F40] mb-1.5">
                      Model Costs Already Incurred
                    </div>
                    <div className="flex items-center justify-center gap-4 text-xs font-bold text-[#1B3B1B]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2E6F40]" />
                        Provider A <span className="font-mono">$200</span>
                      </span>
                      <span className="text-[#9AB591]">|</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2E6F40]" />
                        Provider B <span className="font-mono">$180</span>
                      </span>
                    </div>
                  </div>
                )}

                {/* PROMINENT CENTER SAGE LEDGER CARD */}
                <div
                  className={`relative w-full rounded-2xl border-2 p-5 sm:p-6 shadow-md transition-all duration-300 ${
                    state.ledgerStatus === 'DECLINED'
                      ? 'bg-[#D7E8CD] border-[#DC2626] ring-4 ring-[#FDECEC]'
                      : state.ledgerStatus === 'CHECKING' || state.ledgerStatus === 'LOCKED'
                      ? 'bg-[#D7E8CD] border-[#D97706] ring-4 ring-[#FEF3C7]'
                      : state.ledgerStatus === 'OVERRIDDEN'
                      ? 'bg-[#D7E8CD] border-[#EA580C] ring-4 ring-[#FFF7ED]'
                      : 'bg-gradient-to-b from-[#D7E8CD] to-[#E4F0DC] border-[#9EC092]'
                  }`}
                >
                  {/* Ledger Connection Port Sockets */}
                  {activeTab === 'gate' && (
                    <PortSocket portKey="ledger-in-top-vert" registerPort={registerPort} side="top" tone="green" />
                  )}
                  {activeTab === 'parallel' ? (
                    <>
                      <span
                        ref={(el) => registerPort('ledger-in-top', el)}
                        className="hidden lg:block absolute left-0 top-[34%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-[#2E6F40] bg-white z-20"
                      />
                      <span
                        ref={(el) => registerPort('ledger-in-bottom', el)}
                        className="hidden lg:block absolute left-0 top-[66%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-[#2E6F40] bg-white z-20"
                      />
                    </>
                  ) : (
                    <PortSocket portKey="ledger-in-main" registerPort={registerPort} side="left" tone="green" />
                  )}

                  {/* Output Ports (Upper = Approve/Override, Lower = Decline) */}
                  <span
                    ref={(el) => registerPort('ledger-out-approve', el)}
                    className="hidden lg:block absolute right-0 top-[34%] translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-[#2E6F40] bg-[#E4F0DC] z-20"
                  />
                  <span
                    ref={(el) => registerPort('ledger-out-decline', el)}
                    className="hidden lg:block absolute right-0 top-[70%] translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-[#DC2626] bg-[#FDECEC] z-20"
                  />

                  {/* Ledger Header */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-[#1B3B1B] flex items-center justify-center">
                        <Lock className="w-3.5 h-3.5 text-[#D7E8CD]" />
                      </div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1B3B1B]">
                        {activeTab === 'gate'
                          ? 'Antelimen Budget Check'
                          : 'Antelimen Shared Job Ledger'}
                      </span>
                    </div>

                    {/* Dynamic Real-Time Status Pill */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold tracking-wide border ${ledgerBadgeStyle.bg} ${ledgerBadgeStyle.text} ${ledgerBadgeStyle.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${ledgerBadgeStyle.dot}`} />
                      {state.ledgerStatus}
                    </span>
                  </div>

                  {/* Hero Remaining Balance */}
                  <div className="text-center py-2">
                    <div
                      className={`text-4xl sm:text-[42px] font-extrabold tracking-tight leading-none ${
                        remainingAvailable < 0 ? 'text-[#B91C1C]' : 'text-[#1B3B1B]'
                      }`}
                    >
                      <AnimatedCurrency value={remainingAvailable} compact />
                      <span className="text-lg sm:text-xl font-bold ml-1.5 opacity-80">
                        {remainingAvailable < 0
                          ? '(Override)'
                          : activeTab === 'parallel'
                          ? 'available'
                          : 'left'}
                      </span>
                    </div>

                    {/* Exact Calculation Breakdown */}
                    <div className="mt-2.5 font-mono text-xs font-medium text-[#2A4A2A] bg-white/60 inline-flex flex-wrap items-center justify-center gap-1 px-3 py-1 rounded-lg border border-[#B8D4A8]">
                      <span>{formatCompactDollar(state.budget)} budget</span>
                      <span>−</span>
                      <span>{formatCompactDollar(totalSpent)} spent</span>
                      {state.reserved > 0 && (
                        <>
                          <span>−</span>
                          <span className="text-[#B45309] font-bold">
                            {formatCompactDollar(state.reserved)} reserved
                          </span>
                        </>
                      )}
                      <span>=</span>
                      <span
                        className={`font-bold ${
                          remainingAvailable < 0 ? 'text-[#B91C1C]' : 'text-[#1B3B1B]'
                        }`}
                      >
                        {formatCompactDollar(remainingAvailable)}
                      </span>
                    </div>
                  </div>

                  {/* Scenario 2 Atomic Reservation Callout inside Ledger (Matches Slide 3!) */}
                  {activeTab === 'parallel' && state.s2Phase !== 'idle' && (
                    <div className="mt-3 rounded-xl bg-white/80 border border-[#B8D4A8] px-3.5 py-2.5 text-left space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1B3B1B]">
                          {state.s2Phase === 'reconciled'
                            ? 'Settled A: $65 actual ($15 released)'
                            : 'Accept A: reserve $80'}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#2E6F40]">
                          Lock #1
                        </span>
                      </div>
                      <div className="text-[11.5px] text-[#4A5D4A]">
                        {state.s2Phase === 'reconciled'
                          ? '$55 now available in shared pool for subsequent agents'
                          : '$40 remains for other agents → Agent B ($80) declined'}
                      </div>
                    </div>
                  )}

                  {/* Live Control-Layer Trace Footer */}
                  <div className="mt-4 pt-3 border-t border-[#B8D4A8]/80 flex items-start justify-between gap-2.5 text-[11.5px] text-[#284228]">
                    <span className="leading-snug">{state.ledgerMessage}</span>
                    {state.lastLatency && (
                      <span className="shrink-0 font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-white/75 text-[#1B3B1B] border border-[#B8D4A8]">
                        {state.lastLatency.toFixed(1)}ms
                      </span>
                    )}
                  </div>
                </div>

                {/* Slide 3 Technical Control Principle Caption */}
                {activeTab === 'parallel' && (
                  <div className="text-[11px] font-semibold tracking-tight text-[#2E6F40] bg-[#E4F0DC]/80 px-3.5 py-1.5 rounded-full border border-[#C6DDB8] text-center">
                    SDK/API check + atomic reservation + actual-cost reconciliation
                  </div>
                )}
              </div>

              {/* ============================================================ */}
              {/* RIGHT COLUMN: OUTCOMES (APPROVED / EXECUTE & DECLINED)       */}
              {/* ============================================================ */}
              <div className="flex flex-col gap-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#556955] px-1">
                  Execution Outcomes
                </div>

                {/* UPPER RIGHT CARD: APPROVED / EXECUTE PROVIDER */}
                <div
                  className={`relative rounded-2xl border-2 p-4 sm:p-5 transition-all duration-300 ${
                    (activeTab === 'gate' && state.s1Phase === 'overridden') ||
                    (activeTab === 'parallel' &&
                      (state.s2AgentAStatus === 'reserved' || state.s2AgentAStatus === 'reconciled')) ||
                    (activeTab === 'sandbox' && state.s3ApprovedCount > 0)
                      ? 'bg-[#EEF6E8] border-[#2E6F40] shadow-[0_0_0_4px_rgba(46,111,64,0.12)]'
                      : 'bg-white border-[#DCE5D5]'
                  }`}
                >
                  <PortSocket
                    portKey={
                      activeTab === 'gate'
                        ? 's1-out-approve'
                        : activeTab === 'parallel'
                        ? 's2-out-approve'
                        : 's3-out-approve'
                    }
                    registerPort={registerPort}
                    side="left"
                    tone="green"
                  />

                  {/* SCENARIO 1 APPROVED/OVERRIDE CARD */}
                  {activeTab === 'gate' && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#1B4D29]">
                          <CheckCircle2
                            className={`w-4 h-4 ${
                              state.s1Phase === 'overridden' ? 'text-[#2E6F40]' : 'text-[#9BB593]'
                            }`}
                          />
                          Existing Provider
                        </span>
                        {state.s1Phase === 'overridden' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFF7ED] text-[#9A3412] border border-[#FDBA74]">
                            OVERRIDDEN
                          </span>
                        )}
                      </div>

                      {state.s1Phase === 'overridden' ? (
                        <div className="space-y-1.5">
                          <div className="text-sm font-bold text-[#1B3B1B]">
                            Executed ($150 Committed)
                          </div>
                          <p className="text-xs text-[#2D4F2D]">
                            Authorized override recorded: “{state.overrideReason}”
                          </p>
                        </div>
                      ) : (
                        <div>
                          <div className="text-sm font-bold text-[#4A5D4A]">
                            Standby · Gated by Antelimen
                          </div>
                          <p className="text-xs text-[#6B7F6B] mt-1">
                            Execute only after budget clearance or authorized override.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SCENARIO 2 APPROVED + RECONCILE CARD */}
                  {activeTab === 'parallel' && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#1B4D29]">
                          <CheckCircle2
                            className={`w-4 h-4 ${
                              state.s2AgentAStatus === 'reserved' || state.s2AgentAStatus === 'reconciled'
                                ? 'text-[#2E6F40]'
                                : 'text-[#9BB593]'
                            }`}
                          />
                          {state.s2AgentAStatus === 'reconciled'
                            ? 'Agent A Reconciled'
                            : 'Agent A Proceeds'}
                        </span>
                        {state.s2AgentAStatus === 'reserved' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
                            $80 RESERVED
                          </span>
                        )}
                        {state.s2AgentAStatus === 'reconciled' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]">
                            $65 ACTUAL
                          </span>
                        )}
                      </div>

                      {state.s2AgentAStatus === 'idle' || state.s2AgentAStatus === 'in-flight' ? (
                        <p className="text-xs text-[#6B7F6B]">
                          Awaiting atomic reservation approval within the shared job budget.
                        </p>
                      ) : state.s2AgentAStatus === 'reserved' ? (
                        <div className="space-y-3">
                          <p className="text-xs text-[#284528]">
                            Within shared budget. <strong>$80 hold</strong> locked while provider executes.
                          </p>
                          <button
                            onClick={triggerScenario2Reconcile}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2E6F40] hover:bg-[#1B3B1B] text-white shadow-xs transition-all cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Reconcile Actual Cost ($65)
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-[#166534]">
                            Actual metered cost came in at $65.00
                          </div>
                          <p className="text-xs text-[#2D4F2D]">
                            Antelimen released <strong className="font-mono">+$15.00</strong> back into
                            the Shared Job Ledger ($40 → $55).
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SCENARIO 3 APPROVED CARD */}
                  {activeTab === 'sandbox' && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#1B4D29]">
                          <CheckCircle2 className="w-4 h-4 text-[#2E6F40]" />
                          Approved / Executed
                        </span>
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-[#2E6F40] border border-[#B8D4A8]">
                          {state.s3ApprovedCount} passed
                        </span>
                      </div>

                      {state.s3LastApproved ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#1B3B1B] truncate">
                              {state.s3LastApproved.source}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#2E6F40]">
                              {formatCompactDollar(state.s3LastApproved.amount)}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#4E634E]">
                            {state.s3LastApproved.isOverride
                              ? 'Executed via authorized override'
                              : 'Committed within shared job cap'}{' '}
                            · <span className="font-mono">{state.s3LastApproved.time}</span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-[#6B7F6B]">
                          Cleared model and paid data requests execute against their upstream providers here.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* LOWER RIGHT CARD: DECLINED / BLOCKED */}
                <div
                  className={`relative rounded-2xl border-2 p-4 sm:p-5 transition-all duration-300 ${
                    (activeTab === 'gate' && state.s1Phase === 'declined') ||
                    (activeTab === 'parallel' && state.s2AgentBStatus === 'declined') ||
                    (activeTab === 'sandbox' && state.s3LastDeclined)
                      ? 'bg-[#FDECEC] border-[#DC2626] shadow-[0_0_0_4px_rgba(220,38,38,0.1)]'
                      : 'bg-white border-[#DCE5D5]'
                  }`}
                >
                  <PortSocket
                    portKey={
                      activeTab === 'gate'
                        ? 's1-out-decline'
                        : activeTab === 'parallel'
                        ? 's2-out-decline'
                        : 's3-out-decline'
                    }
                    registerPort={registerPort}
                    side="left"
                    tone="crimson"
                  />

                  {/* SCENARIO 1 DECLINED + AUTHORIZE OVERRIDE */}
                  {activeTab === 'gate' && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider ${
                            state.s1Phase === 'declined' ? 'text-[#B91C1C]' : 'text-[#6B7F6B]'
                          }`}
                        >
                          <XCircle
                            className={`w-4 h-4 ${
                              state.s1Phase === 'declined' ? 'text-[#B91C1C]' : 'text-[#C2B1B1]'
                            }`}
                          />
                          Declined / Blocked
                        </span>
                      </div>

                      {state.s1Phase === 'declined' ? (
                        <div className="space-y-3">
                          <div>
                            <div className="text-base font-extrabold text-[#B91C1C]">
                              Declined: $30 over budget
                            </div>
                            <p className="text-xs text-[#991B1B] mt-0.5">
                              $150 request stopped pre-execution ($120 available). Zero provider cost incurred.
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              setOverrideModal({
                                open: true,
                                request: {
                                  source: 'Paid Supplier Registry API',
                                  category: 'Data',
                                  amount: 150,
                                  shortfall: 30,
                                },
                              })
                            }
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-xs transition-all cursor-pointer"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Authorize Override
                          </button>
                        </div>
                      ) : state.s1Phase === 'overridden' ? (
                        <div className="text-xs text-[#6B7F6B]">
                          Initial block superseded by signed VP Finance override.
                        </div>
                      ) : (
                        <p className="text-xs text-[#6B7F6B]">
                          Requests exceeding the remaining shared job budget are blocked before spend commits.
                        </p>
                      )}
                    </div>
                  )}

                  {/* SCENARIO 2 DECLINED (AGENT B) */}
                  {activeTab === 'parallel' && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider ${
                            state.s2AgentBStatus === 'declined' ? 'text-[#B91C1C]' : 'text-[#6B7F6B]'
                          }`}
                        >
                          <XCircle
                            className={`w-4 h-4 ${
                              state.s2AgentBStatus === 'declined' ? 'text-[#B91C1C]' : 'text-[#C2B1B1]'
                            }`}
                          />
                          {state.s2AgentBStatus === 'declined' ? 'Agent B is Declined' : 'Declined / Blocked'}
                        </span>
                      </div>

                      {state.s2AgentBStatus === 'declined' ? (
                        <div>
                          <div className="text-sm font-extrabold text-[#B91C1C] font-mono">
                            $80 request, $40 left
                          </div>
                          <p className="text-xs text-[#991B1B] mt-1">
                            Atomic reservation prevented concurrent overrun ($160 combined &gt; $120 available).
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-[#6B7F6B]">
                          Concurrent agents exceeding post-lock balance are deterministically rejected.
                        </p>
                      )}
                    </div>
                  )}

                  {/* SCENARIO 3 DECLINED CARD */}
                  {activeTab === 'sandbox' && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider ${
                            state.s3LastDeclined ? 'text-[#B91C1C]' : 'text-[#6B7F6B]'
                          }`}
                        >
                          <XCircle
                            className={`w-4 h-4 ${
                              state.s3LastDeclined ? 'text-[#B91C1C]' : 'text-[#C2B1B1]'
                            }`}
                          />
                          Declined / Blocked
                        </span>
                        <span
                          className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                            state.s3DeclinedCount > 0
                              ? 'bg-white text-[#B91C1C] border-[#F5C2C2]'
                              : 'bg-[#F5F8F2] text-[#6B7F6B] border-[#DCE5D5]'
                          }`}
                        >
                          {state.s3DeclinedCount} blocked
                        </span>
                      </div>

                      {state.s3LastDeclined ? (
                        <div className="space-y-2.5">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#B91C1C] truncate">
                                {state.s3LastDeclined.source}
                              </span>
                              <span className="font-mono text-xs font-extrabold text-[#B91C1C]">
                                {formatCompactDollar(state.s3LastDeclined.amount)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#991B1B] mt-0.5">
                              Exceeds remaining balance by{' '}
                              <strong className="font-mono">
                                {formatCompactDollar(state.s3LastDeclined.shortfall)}
                              </strong>
                              . Raise cap or sign override.
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              setOverrideModal({
                                open: true,
                                request: state.s3LastDeclined,
                              })
                            }
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#B91C1C] hover:bg-[#991B1B] text-white transition-colors cursor-pointer"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Authorize Override ({formatCompactDollar(state.s3LastDeclined.amount)})
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-[#6B7F6B]">
                          Any LLM or paid data call exceeding the remaining shared cap is stopped here.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. REAL-TIME AUDIT TRAIL PANEL */}
        <AuditTrailPanel auditLog={state.auditLog} />
      </main>

      {/* INLINE AUTHORIZED OVERRIDE APPROVAL MODAL */}
      <OverrideModal
        isOpen={overrideModal.open}
        requestInfo={overrideModal.request}
        onCancel={() => setOverrideModal({ open: false, request: null })}
        onConfirm={confirmOverride}
      />
    </div>
  );
}
