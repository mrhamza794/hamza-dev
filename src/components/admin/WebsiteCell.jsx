import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Copy,
  ExternalLink,
  Globe,
  ImageOff,
  Loader2,
  Square,
  XCircle,
} from "lucide-react";
import {
  getWebsiteSoftWarnings,
  normalizeWebsiteUrl,
  websiteDisplayHost,
} from "@/lib/osm/websiteUrl";
import {
  checkWebsiteHealth,
  getCachedWebsiteHealth,
  subscribeWebsiteHealth,
} from "@/lib/osm/websiteHealthClient";

const CARD_WIDTH = 320;
const GAP = 8;

function HealthIcon({ soft, health }) {
  if (soft.level === "warn" && (!health || health.state === "checking" || health.state === "ok")) {
    return (
      <AlertTriangle
        size={14}
        className="shrink-0 text-amber-500"
        aria-label="Soft warning"
      />
    );
  }

  if (!health || health.state === "checking") {
    return <Loader2 size={14} className="shrink-0 animate-spin text-slate-400" aria-label="Checking" />;
  }

  if (health.state === "ok") {
    return <CheckCircle2 size={14} className="shrink-0 text-emerald-500" aria-label="Reachable" />;
  }

  if (health.state === "broken") {
    return <XCircle size={14} className="shrink-0 text-red-500" aria-label="Broken" />;
  }

  return <AlertTriangle size={14} className="shrink-0 text-orange-500" aria-label="Unreachable" />;
}

function healthLabel(soft, health) {
  if (health?.state === "ok") return soft.level === "warn" ? "Reachable (soft warning)" : "Reachable";
  if (health?.state === "broken") return `Broken${health.status ? ` · HTTP ${health.status}` : ""}`;
  if (health?.state === "unreachable") return `Unreachable${health.error ? ` · ${health.error}` : ""}`;
  if (soft.level === "warn") return "Soft warning · checking…";
  return "Checking…";
}

function previewImageUrl(href) {
  if (!href) return null;
  return `https://s.wordpress.com/mshots/v1/${encodeURIComponent(href)}?w=640`;
}

function WebsitePreview({ href, active }) {
  const [status, setStatus] = useState("idle");
  const src = previewImageUrl(href);

  useEffect(() => {
    if (!active || !src) return;
    setStatus("loading");
  }, [active, src]);

  if (!href || !src) return null;

  return (
    <div className="relative mb-2 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-slate-800">
      <div className="aspect-video w-full">
        {status === "loading" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 text-xs admin-text-muted">
            <Loader2 size={18} className="animate-spin" />
            Loading preview…
          </div>
        )}
        {status === "error" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 px-3 text-center text-xs admin-text-muted">
            <ImageOff size={18} />
            Preview unavailable
          </div>
        )}
        {active && (
          <img
            src={src}
            alt={`Preview of ${href}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover object-top transition-opacity ${
              status === "ready" ? "opacity-100" : "opacity-0"
            }`}
            onLoad={() => setStatus("ready")}
            onError={() => setStatus("error")}
          />
        )}
      </div>
    </div>
  );
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export default function WebsiteCell({
  website,
  autoCheck = true,
  selected = false,
  onToggleSelect = null,
}) {
  const raw = website?.trim() || "";
  const href = normalizeWebsiteUrl(raw);
  const soft = getWebsiteSoftWarnings(raw);
  const host = websiteDisplayHost(raw);
  const tipId = useId();

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: "bottom" });
  const [health, setHealth] = useState(() => (raw ? getCachedWebsiteHealth(raw) : null));
  const [copied, setCopied] = useState(false);
  const wrapRef = useRef(null);
  const cardRef = useRef(null);
  const closeTimer = useRef(null);

  useEffect(() => {
    if (!raw) return undefined;
    setHealth(getCachedWebsiteHealth(raw));
    return subscribeWebsiteHealth(raw, setHealth);
  }, [raw]);

  useEffect(() => {
    if (!raw || !autoCheck || !href) return;
    const existing = getCachedWebsiteHealth(raw);
    if (existing && existing.state !== "checking") return;
    const t = setTimeout(() => {
      checkWebsiteHealth(raw).catch(() => {});
    }, 120);
    return () => clearTimeout(t);
  }, [raw, href, autoCheck]);

  useEffect(() => {
    return () => clearTimeout(closeTimer.current);
  }, []);

  const updatePosition = () => {
    const anchor = wrapRef.current;
    if (!anchor || typeof window === "undefined") return;

    const rect = anchor.getBoundingClientRect();
    const cardEl = cardRef.current;
    const cardHeight = cardEl?.offsetHeight || 360;
    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;
    // Prefer below near sticky header / top rows; above when there's room
    const placement =
      spaceAbove < cardHeight + GAP + 56 && spaceBelow > spaceAbove ? "bottom" : "top";

    const left = clamp(rect.left, 8, window.innerWidth - CARD_WIDTH - 8);
    const top =
      placement === "bottom"
        ? rect.bottom + GAP
        : Math.max(8, rect.top - cardHeight - GAP);

    setCoords({ top, left, placement });
  };

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();
    // Recalc after preview/layout settles
    const t = setTimeout(updatePosition, 50);
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  if (!raw) {
    return <span className="admin-text-muted">—</span>;
  }

  const show = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };

  const hide = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 160);
  };

  const copyUrl = async () => {
    const text = href || raw;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  };

  const recheck = () => {
    checkWebsiteHealth(raw, { force: true }).catch(() => {});
  };

  const card =
    open &&
    typeof document !== "undefined" &&
    createPortal(
      <div
        ref={cardRef}
        id={tipId}
        role="tooltip"
        style={{
          position: "fixed",
          top: coords.top,
          left: coords.left,
          width: CARD_WIDTH,
          zIndex: 100,
        }}
        className="rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xl dark:border-white/10 dark:bg-slate-900"
        onMouseEnter={show}
        onMouseLeave={hide}
      >
        <WebsitePreview href={href} active={open} />

        <div className="mb-2 flex items-start gap-2">
          <Globe size={16} className="mt-0.5 shrink-0 text-purple-500" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{host}</p>
            <p className="mt-0.5 break-all text-xs admin-text-muted">{href || raw}</p>
          </div>
        </div>

        <div className="mb-2 flex items-center gap-1.5 text-xs">
          <HealthIcon soft={soft} health={health} />
          <span className="admin-text-muted">{healthLabel(soft, health)}</span>
          {typeof health?.ms === "number" && health.state !== "checking" && (
            <span className="admin-text-muted">· {health.ms}ms</span>
          )}
        </div>

        {soft.reasons.length > 0 && (
          <ul className="mb-2 space-y-0.5 rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            {soft.reasons.map((reason) => (
              <li key={reason}>⚠ {reason}</li>
            ))}
          </ul>
        )}

        {(health?.state === "broken" || health?.state === "unreachable") && health?.error && (
          <p className="mb-2 rounded-lg bg-red-50 px-2 py-1.5 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {health.error}
            {health.status ? ` (HTTP ${health.status})` : ""}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5">
          {typeof onToggleSelect === "function" && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleSelect();
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                selected
                  ? "bg-purple-600 text-white hover:bg-purple-500"
                  : "border border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
              }`}
            >
              {selected ? <CheckSquare size={12} /> : <Square size={12} />}
              {selected ? "Selected" : "Select"}
            </button>
          )}
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-purple-500"
            >
              <ExternalLink size={12} />
              Open
            </a>
          )}
          <button
            type="button"
            onClick={copyUrl}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
          >
            <Copy size={12} />
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={recheck}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
          >
            Recheck
          </button>
        </div>
      </div>,
      document.body
    );

  return (
    <div
      ref={wrapRef}
      className="relative inline-flex max-w-full items-center gap-1.5"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      <HealthIcon soft={soft} health={health} />
      <button
        type="button"
        className="max-w-40 truncate text-left text-purple-600 hover:underline dark:text-purple-400"
        aria-describedby={open ? tipId : undefined}
        title={raw}
      >
        {host}
      </button>
      {card}
    </div>
  );
}
