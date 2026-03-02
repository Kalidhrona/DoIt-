import { useState, useEffect, useRef } from "react";

const C = {
  bg: "#0a0906",
  bg2: "#0f0d0a",
  surface: "#141209",
  card: "#1a1712",
  cardBorder: "#2e2a1f",
  cardHover: "#201d14",
  accent: "#c9922a",
  accentDim: "rgba(201,146,42,0.10)",
  accentMid: "rgba(201,146,42,0.22)",
  accentBright: "#e8b84b",
  green: "#5fb876",
  greenDim: "rgba(95,184,118,0.10)",
  amber: "#d4822a",
  amberDim: "rgba(212,130,42,0.12)",
  rose: "#c95050",
  roseDim: "rgba(201,80,80,0.10)",
  text: "#f0ead8",
  textSub: "#8a7d62",
  textDim: "#4a4232",
  line: "#1e1b12",
  cbBorder: "#5a5040",
};

const FA = "'JetBrains Mono','Fira Code',monospace";
const FS = "'IBM Plex Serif',Georgia,serif";

const QUOTES = [
  { q: "The secret of getting ahead is getting started.", a: "Mark Twain" },
  { q: "Focus on being productive instead of busy.", a: "Tim Ferriss" },
  { q: "Small daily improvements lead to stunning results.", a: "Robin Sharma" },
  { q: "Action is the foundational key to all success.", a: "Pablo Picasso" },
  { q: "Energy and persistence conquer all things.", a: "Benjamin Franklin" },
  { q: "Done is better than perfect.", a: "Sheryl Sandberg" },
];

const TASKS = [
  {
    id: 1,
    title: "Morning run — 5km",
    time: "06:30",
    priority: "high",
    completed: false,
    type: "habit",
    notes: "Track via Strava",
  },
  {
    id: 2,
    title: "Review Q2 roadmap deck",
    time: "09:00",
    priority: "high",
    completed: true,
    type: "one-time",
    notes: "Present to leadership 11 AM",
  },
  {
    id: 3,
    title: "Deep work block",
    time: "09:30",
    priority: "high",
    completed: false,
    type: "daily",
    notes: "No Slack, no email",
  },
  {
    id: 4,
    title: "Sync with design team",
    time: "11:30",
    priority: "medium",
    completed: false,
    type: "recurring",
    notes: "Figma handoff",
  },
  {
    id: 5,
    title: "Lunch & walk",
    time: "13:00",
    priority: "low",
    completed: false,
    type: "daily",
    notes: "",
  },
  {
    id: 6,
    title: "Code review — auth PR",
    time: "14:30",
    priority: "medium",
    completed: false,
    type: "one-time",
    notes: "feature/oauth-refresh",
  },
  {
    id: 7,
    title: "Read — 20 pages",
    time: "20:00",
    priority: "low",
    completed: false,
    type: "habit",
    notes: "The Pragmatic Programmer",
  },
  {
    id: 8,
    title: "Journaling",
    time: "21:30",
    priority: "medium",
    completed: false,
    type: "habit",
    notes: "",
  },
];

const WEEK = [
  { d: "M", v: 0.78 },
  { d: "T", v: 0.55 },
  { d: "W", v: 0.89 },
  { d: "T", v: 1.0 },
  { d: "F", v: 0.67 },
  { d: "S", v: 0.44 },
  { d: "S", v: 0.33 },
];

const AI_MAP = {
  schedule:
    "Your schedule looks front-loaded. High-priority tasks cluster 09:00–11:00, aligning with your cognitive peak. Guard that block strictly — no meetings before 11:30.",
  focus:
    "Over 4 weeks: focus quality peaks Tuesday and Thursday mornings. You produce 40% more output in those windows. Mark them as protected deep-work blocks.",
  habits:
    "Streak strongest for journaling (19d), weakest for morning runs (4d). Data shows you skip runs when sleeping past 06:15. An earlier buffer alarm may help.",
  productivity:
    "This week: 74% completion — up from 61%. Biggest gain: afternoon tasks. You now finish 80% of post-14:00 items vs 45% previously.",
  default:
    "Analyzed 30 days of data. Peak hours: 09:00–11:00 and 20:00–21:30. Highest-risk procrastination window: 14:00–16:00. Schedule lighter tasks there.",
};

const pa = (p: string) =>
  p === "high" ? C.rose : p === "medium" ? C.amber : C.green;
const pd = (p: string) =>
  p === "high" ? C.roseDim : p === "medium" ? C.amberDim : C.greenDim;
const fmt12 = (t: string | null) => {
  if (!t) return null;
  const [hStr, m] = t.split(":");
  const h = parseInt(hStr, 10);
  return {
    h: String(h % 12 === 0 ? 12 : h % 12),
    m,
    ampm: h < 12 ? "AM" : "PM",
  };
};
const toMins = (t: string | null) => {
  if (!t) return null;
  const [h, m] = t.split(":");
  return +h * 60 + +m;
};

const getConflicts = (tasks: typeof TASKS) => {
  const withTime = tasks.filter((t) => t.time && !t.completed);
  const ids = new Set<number>();
  for (let i = 0; i < withTime.length; i += 1) {
    for (let j = i + 1; j < withTime.length; j += 1) {
      if (
        Math.abs(
          (toMins(withTime[i].time) ?? 0) -
            (toMins(withTime[j].time) ?? 0)
        ) < 30
      ) {
        ids.add(withTime[i].id);
        ids.add(withTime[j].id);
      }
    }
  }
  return ids;
};

function SwipeableTask({
  task,
  onDelete,
  onToggle,
  justCompleted,
  hasConflict,
}: {
  task: (typeof TASKS)[number];
  onDelete: (id: number) => void;
  onToggle: (id: number) => void;
  justCompleted: boolean;
  hasConflict: boolean;
}) {
  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const startX = useRef<number | null>(null);
  const threshold = 80;

  const onTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    setSwiping(true);
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (startX.current === null) return;
    const dx = e.touches[0].clientX - startX.current;
    if (dx < 0) setSwipeX(Math.max(dx, -130));
  };
  const onTouchEnd = () => {
    if (swipeX < -threshold) onDelete(task.id);
    else setSwipeX(0);
    setSwiping(false);
    startX.current = null;
  };

  const t12 = fmt12(task.time);

  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        marginBottom: 4,
        position: "relative",
        overflow: "hidden",
        animation: "slideUp 0.35s cubic-bezier(0.22,1,0.36,1) both",
      }}
    >
      <div
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          bottom: 0,
          width: 130,
          background: `linear-gradient(90deg, transparent, ${C.roseDim} 30%, rgba(239,65,97,0.25))`,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          paddingRight: 18,
          borderRadius: 10,
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke={C.rose}
          strokeWidth="2"
          strokeLinecap="round"
        >
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14H6L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
          <path d="M9 6V4h6v2" />
        </svg>
      </div>

      <div
        style={{
          width: 42,
          paddingTop: 16,
          flexShrink: 0,
          textAlign: "right",
          zIndex: 1,
        }}
      >
        {t12 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
            }}
          >
            <div
              style={{
                fontFamily: FA,
                fontSize: 12,
                fontWeight: 600,
                color: hasConflict ? C.amber : C.textSub,
                lineHeight: 1,
                letterSpacing: "-0.5px",
              }}
            >
              {t12.h}:{t12.m}
            </div>
            <div
              style={{
                fontFamily: FA,
                fontSize: 8,
                color: hasConflict ? C.amber : C.textDim,
                marginTop: 2,
                letterSpacing: "0.06em",
              }}
            >
              {t12.ampm}
            </div>
          </div>
        ) : (
          <div style={{ fontFamily: FA, fontSize: 11, color: C.textDim }}>—</div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          flexShrink: 0,
          zIndex: 1,
        }}
      >
        <div style={{ width: 1, height: 16, background: C.line }} />
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: task.completed
              ? C.accent
              : hasConflict
                ? C.amber
                : C.cardBorder,
            border: `1.5px solid ${
              task.completed
                ? C.accentBright
                : hasConflict
                  ? C.amber
                  : C.textDim
            }`,
          }}
        />
        <div style={{ width: 1, flex: 1, minHeight: 14, background: C.line }} />
      </div>

      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={{
          flex: 1,
          background: C.card,
          borderRadius: 10,
          padding: "11px 12px",
          border: `1px solid ${hasConflict ? `${C.amber}60` : C.cardBorder}`,
          opacity: task.completed ? 0.44 : 1,
          transform: `translateX(${swipeX}px)`,
          transition: swiping
            ? "none"
            : "transform 0.3s cubic-bezier(0.22,1,0.36,1), opacity 0.2s",
          position: "relative",
          overflow: "hidden",
          zIndex: 1,
          cursor: "default",
          boxShadow: hasConflict ? `0 0 0 1px ${C.amber}30` : "none",
          animation: justCompleted ? "cardComplete 0.6s ease" : "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 2,
            height: "100%",
            background: pa(task.priority),
            opacity: task.completed ? 0.3 : 0.75,
          }}
        />

        {hasConflict && !task.completed && (
          <div
            style={{
              position: "absolute",
              top: 7,
              right: 7,
              background: C.amberDim,
              border: `1px solid ${C.amber}60`,
              borderRadius: 5,
              padding: "1px 6px",
              fontFamily: FA,
              fontSize: 7,
              color: C.amber,
              fontWeight: 700,
              letterSpacing: "0.06em",
            }}
          >
            OVERLAP
          </div>
        )}

        <div style={{ paddingLeft: 8, display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontFamily: FA,
                fontSize: 12,
                fontWeight: 500,
                color: C.text,
                textDecoration: task.completed ? "line-through" : "none",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                paddingRight: hasConflict ? 60 : 0,
              }}
            >
              {task.title}
            </div>
            {task.notes ? (
              <div
                style={{
                  fontFamily: FA,
                  fontSize: 10,
                  color: C.textDim,
                  marginTop: 3,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {task.notes}
              </div>
            ) : null}
            <div style={{ display: "flex", gap: 5, marginTop: 6 }}>
              <span
                style={{
                  fontFamily: FA,
                  fontSize: 8,
                  background: pd(task.priority),
                  color: pa(task.priority),
                  padding: "2px 7px",
                  borderRadius: 4,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                }}
              >
                {task.priority.toUpperCase()}
              </span>
              <span
                style={{
                  fontFamily: FA,
                  fontSize: 8,
                  background: C.accentDim,
                  color: C.accentBright,
                  padding: "2px 7px",
                  borderRadius: 4,
                  fontWeight: 600,
                  letterSpacing: "0.04em",
                }}
              >
                {task.type.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="cb-wrap" style={{ position: "relative", flexShrink: 0 }}>
            {justCompleted && (
              <div
                style={{
                  position: "absolute",
                  inset: -4,
                  borderRadius: 12,
                  border: `2px solid ${C.accentBright}`,
                  animation: "rippleBurst 0.5s ease-out forwards",
                  pointerEvents: "none",
                }}
              />
            )}
            <button
              onClick={() => onToggle(task.id)}
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                border: `1.5px solid ${task.completed ? C.accent : C.cbBorder}`,
                background: task.completed ? C.accentDim : "transparent",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition:
                  "border-color 0.2s, background 0.2s, transform 0.22s cubic-bezier(0.34,1.56,0.64,1)",
                animation: justCompleted ? "boxGlow 0.6s ease" : "none",
                transform: justCompleted ? "scale(1.2)" : "scale(1)",
                outline: "none",
              }}
            >
              {task.completed ? (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    overflow: "visible",
                    filter: `drop-shadow(0 0 4px ${C.accentBright})`,
                  }}
                >
                  <polyline
                    points="20 6 9 17 4 12"
                    strokeDasharray="28"
                    strokeDashoffset="0"
                    style={{
                      animation: justCompleted
                        ? "tickDraw 0.45s cubic-bezier(0.22,1,0.36,1) forwards"
                        : "none",
                    }}
                  />
                </svg>
              ) : (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={C.cbBorder}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="cb-ghost"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PriorityRings({ tasks }: { tasks: typeof TASKS }) {
  const groups = [
    {
      label: "HIGH",
      color: C.rose,
      dim: C.roseDim,
      items: tasks.filter((t) => t.priority === "high"),
    },
    {
      label: "MED",
      color: C.amber,
      dim: C.amberDim,
      items: tasks.filter((t) => t.priority === "medium"),
    },
    {
      label: "LOW",
      color: C.green,
      dim: C.greenDim,
      items: tasks.filter((t) => t.priority === "low"),
    },
  ];
  const size = 64;
  const stroke = 5;
  const r2 = (size - stroke) / 2;
  const circ2 = 2 * Math.PI * r2;
  return (
    <div
      style={{
        background: C.card,
        border: `1px solid ${C.cardBorder}`,
        borderRadius: 10,
        padding: "14px 16px",
        marginBottom: 12,
      }}
    >
      <div
        style={{
          fontFamily: FA,
          fontSize: 8,
          color: C.textDim,
          letterSpacing: "0.16em",
          marginBottom: 14,
        }}
      >
        ── PRIORITY BREAKDOWN
      </div>
      <div style={{ display: "flex", justifyContent: "space-around" }}>
        {groups.map((g) => {
          const total = g.items.length;
          const comp = g.items.filter((t) => t.completed).length;
          const pct = total > 0 ? comp / total : 0;
          return (
            <div
              key={g.label}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div style={{ position: "relative", width: size, height: size }}>
                <svg
                  width={size}
                  height={size}
                  viewBox={`0 0 ${size} ${size}`}
                  style={{ transform: "rotate(-90deg)" }}
                >
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r2}
                    fill="none"
                    stroke={g.dim}
                    strokeWidth={stroke}
                  />
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r2}
                    fill="none"
                    stroke={g.color}
                    strokeWidth={stroke}
                    strokeDasharray={`${pct * circ2} ${circ2}`}
                    strokeLinecap="round"
                    style={{
                      transition:
                        "stroke-dasharray 0.9s cubic-bezier(0.22,1,0.36,1)",
                      filter: `drop-shadow(0 0 4px ${g.color}80)`,
                    }}
                  />
                </svg>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      fontFamily: FA,
                      fontSize: 14,
                      fontWeight: 800,
                      color: g.color,
                      letterSpacing: "-0.5px",
                      lineHeight: 1,
                    }}
                  >
                    {comp}/{total}
                  </div>
                </div>
              </div>
              <div
                style={{
                  fontFamily: FA,
                  fontSize: 8,
                  color: C.textDim,
                  letterSpacing: "0.1em",
                  fontWeight: 600,
                }}
              >
                {g.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StreakFlame({ streak, justIncreased }: { streak: number; justIncreased: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, position: "relative" }}>
      <div style={{ position: "relative", animation: justIncreased ? "flamePulse 0.6s ease" : "none" }}>
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill={justIncreased ? C.amber : "#f0a02066"}
          stroke={C.amber}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            filter: justIncreased ? `drop-shadow(0 0 8px ${C.amber})` : "none",
            transition: "filter 0.4s",
          }}
        >
          <path d="M12 2C9 7 6 9 6 13a6 6 0 0 0 12 0c0-4-3-6-6-11z" />
          <path
            d="M12 18c-1.66 0-3-1.34-3-3 0-1.5 1.5-2.5 3-4 1.5 1.5 3 2.5 3 4 0 1.66-1.34 3-3 3z"
            fill={justIncreased ? "#fff8" : "#f0a02033"}
            stroke="none"
          />
        </svg>
        {justIncreased && (
          <div
            style={{
              position: "absolute",
              top: -14,
              left: "50%",
              transform: "translateX(-50%)",
              fontFamily: FA,
              fontSize: 9,
              color: C.amber,
              fontWeight: 800,
              whiteSpace: "nowrap",
              animation: "floatUp 0.8s ease forwards",
            }}
          >
            +1 🔥
          </div>
        )}
      </div>
      <div>
        <div
          style={{
            fontFamily: FA,
            fontSize: 19,
            fontWeight: 800,
            color: C.amber,
            letterSpacing: "-1px",
            lineHeight: 1,
          }}
        >
          {streak}d
        </div>
        <div
          style={{
            fontFamily: FA,
            fontSize: 8,
            color: C.textDim,
            marginTop: 3,
            letterSpacing: "0.12em",
          }}
        >
          STREAK
        </div>
      </div>
    </div>
  );
}

function UsernameSetup({ onDone }: { onDone: (name: string) => void }) {
  const [name, setName] = useState("");
  const [phase, setPhase] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const t = [
      setTimeout(() => setPhase(1), 100),
      setTimeout(() => setPhase(2), 500),
      setTimeout(() => {
        setPhase(3);
        setTimeout(() => inputRef.current?.focus(), 200);
      }, 900),
    ];
    return () => t.forEach(clearTimeout);
  }, []);

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter your name.");
      return;
    }
    if (trimmed.length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (trimmed.length > 24) {
      setError("Name must be under 24 characters.");
      return;
    }
    setSubmitting(true);
    setError("");
    setTimeout(() => onDone(trimmed), 600);
  };

  const avatarLetter = name.trim()[0]?.toUpperCase() || "?";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: C.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9998,
        padding: "0 28px",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${C.cardBorder}50 1px,transparent 1px),linear-gradient(90deg,${C.cardBorder}50 1px,transparent 1px)`,
          backgroundSize: "40px 40px",
          opacity: 0.3,
        }}
      />

      <div style={{ position: "relative", width: "100%", maxWidth: 360 }}>
        <div
          style={{
            opacity: phase >= 1 ? 1 : 0,
            transform: phase >= 1 ? "translateY(0)" : "translateY(12px)",
            transition: "all 0.5s cubic-bezier(0.22,1,0.36,1)",
            textAlign: "center",
            marginBottom: 36,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: C.card,
              border: `1px solid ${C.cardBorder}`,
              borderRadius: 12,
              padding: "8px 16px",
            }}
          >
            <div
              style={{
                width: 20,
                height: 20,
                background: C.accent,
                borderRadius: 6,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <span
              style={{
                fontFamily: FA,
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: "-0.5px",
                color: C.text,
              }}
            >
              Do<span style={{ color: C.accent }}>It</span>
              <span style={{ color: C.textDim, fontWeight: 300 }}>!</span>
            </span>
          </div>
        </div>

        <div
          style={{
            opacity: phase >= 2 ? 1 : 0,
            transform: phase >= 2 ? "translateY(0)" : "translateY(14px)",
            transition: "all 0.55s cubic-bezier(0.22,1,0.36,1) 0.1s",
            marginBottom: 28,
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: FS,
              fontStyle: "italic",
              fontSize: 26,
              fontWeight: 600,
              color: C.text,
              lineHeight: 1.2,
              marginBottom: 8,
            }}
          >
            What should we
            <br />
            call you?
          </div>
          <div
            style={{
              fontFamily: FA,
              fontSize: 10,
              color: C.textDim,
              letterSpacing: "0.1em",
            }}
          >
            THIS NAME WILL APPEAR IN YOUR APP
          </div>
        </div>

        <div
          style={{
            opacity: phase >= 3 ? 1 : 0,
            transition: "opacity 0.4s 0.2s",
            display: "flex",
            justifyContent: "center",
            marginBottom: 24,
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: "linear-gradient(135deg,#b8822a,#7a4f1a)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: FA,
              fontSize: 26,
              fontWeight: 800,
              color: "white",
              boxShadow: `0 4px 24px rgba(201,146,42,0.4)`,
              transition: "all 0.3s cubic-bezier(0.34,1.56,0.64,1)",
              transform: name.trim().length > 0 ? "scale(1.08)" : "scale(1)",
              border: `2px solid ${
                name.trim().length > 0 ? C.accent : C.cardBorder
              }`,
            }}
          >
            {avatarLetter}
          </div>
        </div>

        <div
          style={{
            opacity: phase >= 3 ? 1 : 0,
            transform: phase >= 3 ? "translateY(0)" : "translateY(10px)",
            transition: "all 0.5s cubic-bezier(0.22,1,0.36,1) 0.15s",
          }}
        >
          <div
            style={{
              background: C.card,
              border: `1px solid ${
                error ? C.rose : name.trim().length > 0 ? C.accent : C.cardBorder
              }`,
              borderRadius: 14,
              padding: "4px 8px 4px 18px",
              display: "flex",
              alignItems: "center",
              gap: 8,
              transition: "border-color 0.2s",
              boxShadow:
                name.trim().length > 0 ? `0 0 0 3px ${C.accentDim}` : "none",
              marginBottom: 8,
            }}
          >
            <input
              ref={inputRef}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              placeholder="Enter your name..."
              maxLength={24}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                outline: "none",
                fontFamily: FS,
                fontStyle: "italic",
                fontSize: 18,
                color: C.text,
                padding: "14px 0",
                letterSpacing: "0.01em",
              }}
            />
            <div
              style={{
                fontFamily: FA,
                fontSize: 9,
                color: name.length > 18 ? C.amber : C.textDim,
                flexShrink: 0,
                paddingRight: 4,
              }}
            >
              {name.length}/24
            </div>
          </div>

          <div style={{ height: 16, marginBottom: 20 }}>
            {error && (
              <div
                style={{
                  fontFamily: FA,
                  fontSize: 10,
                  color: C.rose,
                  letterSpacing: "0.04em",
                  paddingLeft: 4,
                  animation: "slideUp 0.2s ease",
                }}
              >
                ⚠ {error}
              </div>
            )}
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting}
            style={{
              width: "100%",
              background: name.trim().length >= 2 ? C.accent : "transparent",
              border: `1.5px solid ${
                name.trim().length >= 2 ? C.accent : C.cardBorder
              }`,
              borderRadius: 12,
              padding: "15px",
              cursor: name.trim().length >= 2 ? "pointer" : "default",
              fontFamily: FA,
              fontSize: 13,
              fontWeight: 700,
              color: name.trim().length >= 2 ? "white" : C.textDim,
              letterSpacing: "0.08em",
              transition: "all 0.25s cubic-bezier(0.34,1.56,0.64,1)",
              boxShadow:
                name.trim().length >= 2
                  ? `0 4px 20px rgba(201,146,42,0.4)`
                  : "none",
              transform: submitting ? "scale(0.97)" : "scale(1)",
            }}
          >
            {submitting ? "SETTING UP..." : "LET'S GO →"}
          </button>

          <div style={{ textAlign: "center", marginTop: 16 }}>
            <button
              onClick={() => onDone("User")}
              style={{
                background: "transparent",
                border: "none",
                fontFamily: FA,
                fontSize: 10,
                color: C.textDim,
                cursor: "pointer",
                letterSpacing: "0.06em",
                textDecoration: "underline",
                textUnderlineOffset: 3,
              }}
            >
              skip for now
            </button>
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 32,
          display: "flex",
          alignItems: "center",
          gap: 7,
          opacity: phase >= 3 ? 0.8 : 0,
          transition: "opacity 0.5s 0.4s",
        }}
      >
        <div style={{ width: 16, height: 1, background: C.textDim, opacity: 0.3 }} />
        <div
          style={{
            fontFamily: FS,
            fontStyle: "italic",
            fontSize: 10,
            color: C.textDim,
          }}
        >
          crafted by <span style={{ color: C.accentBright, fontStyle: "normal", fontWeight: 600 }}>Dhrona</span>
        </div>
        <div style={{ width: 16, height: 1, background: C.textDim, opacity: 0.3 }} />
      </div>
    </div>
  );
}

function Intro({ onDone }: { onDone: () => void }) {
  const [ph, setPh] = useState(0);
  useEffect(() => {
    const t = [
      setTimeout(() => setPh(1), 300),
      setTimeout(() => setPh(2), 900),
      setTimeout(() => setPh(3), 1600),
      setTimeout(() => onDone(), 2900),
    ];
    return () => t.forEach(clearTimeout);
  }, [onDone]);
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: C.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${C.cardBorder}50 1px,transparent 1px),linear-gradient(90deg,${C.cardBorder}50 1px,transparent 1px)`,
          backgroundSize: "40px 40px",
          opacity: 0.35,
        }}
      />
      <div
        style={{
          position: "relative",
          textAlign: "center",
          opacity: ph >= 1 ? 1 : 0,
          transform: ph >= 1 ? "translateY(0)" : "translateY(22px)",
          transition: "all 0.8s cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 15,
            background: C.accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 26px",
            boxShadow: `0 0 48px rgba(201,146,42,0.55)`,
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div
          style={{
            fontFamily: FA,
            fontSize: 50,
            fontWeight: 800,
            letterSpacing: "-3px",
            lineHeight: 1,
            color: C.text,
          }}
        >
          Do<span style={{ color: C.accent }}>It</span>
          <span style={{ color: C.textDim, fontWeight: 300 }}>!</span>
        </div>
        <div
          style={{
            opacity: ph >= 2 ? 1 : 0,
            transform: ph >= 2 ? "translateY(0)" : "translateY(10px)",
            transition: "all 0.5s ease 0.1s",
            marginTop: 12,
            fontFamily: FS,
            fontStyle: "italic",
            fontSize: 14,
            color: C.textSub,
          }}
        >
          Intelligent Productivity System
        </div>
        <div style={{ overflow: "hidden", height: 1, marginTop: 20, display: "flex", justifyContent: "center" }}>
          <div
            style={{
              width: ph >= 3 ? 44 : 0,
              height: 1,
              background: C.accent,
              transition: "width 0.6s cubic-bezier(0.22,1,0.36,1)",
              boxShadow: `0 0 10px ${C.accent}`,
            }}
          />
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 52,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div
          style={{
            fontFamily: FA,
            fontSize: 10,
            color: C.textDim,
            letterSpacing: "0.18em",
            opacity: ph >= 3 ? 0.5 : 0,
            transition: "opacity 0.5s 0.2s",
          }}
        >
          INITIALIZING...
        </div>
        <div
          style={{
            opacity: ph >= 3 ? 1 : 0,
            transition: "opacity 0.6s 0.35s",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <div style={{ width: 16, height: 1, background: C.textDim, opacity: 0.4 }} />
          <div
            style={{
              fontFamily: FS,
              fontStyle: "italic",
              fontSize: 11,
              color: C.textDim,
              letterSpacing: "0.04em",
            }}
          >
            crafted by <span style={{ color: C.accentBright, fontWeight: 600, fontStyle: "normal", letterSpacing: "0.08em" }}>Dhrona</span>
          </div>
          <div style={{ width: 16, height: 1, background: C.textDim, opacity: 0.4 }} />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [intro, setIntro] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [username, setUsername] = useState("Alex Chen");
  const [tab, setTab] = useState("today");
  const [tasks, setTasks] = useState(TASKS);
  const [modal, setModal] = useState(false);
  const [nt, setNt] = useState({
    title: "",
    time: "",
    priority: "medium",
    notes: "",
    type: "one-time",
  });
  const [msgs, setMsgs] = useState([
    {
      role: "ai",
      text: "System online. I've analyzed your schedule and behavioral patterns. What would you like to optimize today?",
    },
  ]);
  const [aiIn, setAiIn] = useState("");
  const [aiTyping, setAiTyping] = useState(false);
  const [focusTime, setFocusTime] = useState(25 * 60);
  const [focusMode, setFocusMode] = useState("focus");
  const [focusRun, setFocusRun] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [justCompleted, setJustCompleted] = useState<number | null>(null);
  const [streak, setStreak] = useState(7);
  const [streakFlash, setStreakFlash] = useState(false);
  const [quote] = useState(QUOTES[new Date().getDay() % QUOTES.length]);
  const [scrolled, setScrolled] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const chatEnd = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inp = {
    background: C.card,
    border: `1px solid ${C.cardBorder}`,
    borderRadius: 10,
    padding: "12px 14px",
    color: C.text,
    fontSize: 13,
    outline: "none",
    width: "100%",
    fontFamily: FA,
  };

  useEffect(() => {
    if (!intro) setTimeout(() => setReady(true), 60);
  }, [intro]);
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);
  useEffect(() => {
    if (focusRun && focusTime > 0) {
      timerRef.current = setInterval(() => setFocusTime((t) => t - 1), 1000);
    } else if (focusTime === 0) {
      setFocusRun(false);
      pop("Session complete.");
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [focusRun, focusTime]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handler = () => setScrolled(el.scrollTop > 60);
    el.addEventListener("scroll", handler, { passive: true });
    return () => el.removeEventListener("scroll", handler);
  }, [ready]);

  const pop = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const toggleTask = (id: number) => {
    const task = tasks.find((t) => t.id === id);
    const wasCompleted = task?.completed;
    setTasks((t) => t.map((x) => (x.id === id ? { ...x, completed: !x.completed } : x)));
    if (!wasCompleted) {
      setJustCompleted(id);
      setTimeout(() => setJustCompleted(null), 600);
      if (Math.random() > 0.8) {
        setStreak((s) => s + 1);
        setStreakFlash(true);
        setTimeout(() => setStreakFlash(false), 1200);
      }
    }
  };

  const deleteTask = (id: number) => {
    setTasks((t) => t.filter((x) => x.id !== id));
    pop("Task removed.");
  };
  const addTask = () => {
    if (!nt.title.trim()) return;
    setTasks((t) => [...t, { ...nt, id: Date.now(), completed: false }]);
    setNt({ title: "", time: "", priority: "medium", notes: "", type: "one-time" });
    setModal(false);
    pop("Task added.");
  };
  const sendAI = () => {
    if (!aiIn.trim()) return;
    const q = aiIn.toLowerCase();
    setMsgs((m) => [...m, { role: "user", text: aiIn }]);
    setAiIn("");
    setAiTyping(true);
    setTimeout(() => {
      const r =
        q.includes("schedule") || q.includes("plan")
          ? AI_MAP.schedule
          : q.includes("focus") || q.includes("deep")
            ? AI_MAP.focus
            : q.includes("habit") || q.includes("streak")
              ? AI_MAP.habits
              : q.includes("produc") || q.includes("rate")
                ? AI_MAP.productivity
                : AI_MAP.default;
      setMsgs((m) => [...m, { role: "ai", text: r }]);
      setAiTyping(false);
    }, 1300);
  };

  const done = tasks.filter((t) => t.completed).length;
  const pct = Math.round((done / tasks.length) * 100);
  const sorted = [...tasks].sort((a, b) => (!a.time ? 1 : !b.time ? -1 : a.time.localeCompare(b.time)));
  const conflicts = getConflicts(tasks);
  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const focusDur = focusMode === "focus" ? 25 * 60 : focusMode === "short" ? 5 * 60 : 15 * 60;
  const focusPct = (focusDur - focusTime) / focusDur;
  const r = 54;
  const circ = 2 * Math.PI * r;
  const dateStr = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).toUpperCase();
  const settingsGroups: Array<{
    s: string;
    items: Array<{
      l: string;
      sub: string;
      tog?: boolean;
      on?: boolean;
      arr?: boolean;
      dot?: boolean;
      act?: string;
      danger?: boolean;
    }>;
  }> = [
    {
      s: "NOTIFICATIONS",
      items: [
        { l: "Task Reminders", sub: "Alert before each task", tog: true, on: true },
        { l: "Quiet Hours", sub: "23:00 — 07:00", tog: true, on: false },
        { l: "Snooze Duration", sub: "10 minutes", arr: true },
      ],
    },
    {
      s: "APPEARANCE",
      items: [
        { l: "Dark Mode", sub: "System default", tog: true, on: true },
        { l: "Accent Color", sub: "Indigo", dot: true },
      ],
    },
    {
      s: "DATA & SYNC",
      items: [
        { l: "Cloud Sync", sub: "Synced 2 min ago", tog: true, on: true },
        { l: "Export Report", sub: "Download as PDF", act: "Export" },
        { l: "Clear All Data", sub: "Irreversible action", danger: true },
      ],
    },
  ];

  if (intro) return <Intro onDone={() => { setIntro(false); setShowSetup(true); }} />;
  if (showSetup) return <UsernameSetup onDone={(name) => { setUsername(name); setShowSetup(false); }} />;

  return (
    <div
      style={{
        fontFamily: FA,
        background: C.bg,
        color: C.text,
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700;800&family=IBM+Plex+Serif:ital,wght@0,300;0,400;0,600;1,300;1,400&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
        ::-webkit-scrollbar{display:none;}
        input,select,textarea,button{font-family:${FA};}
        @keyframes slideUp{from{opacity:0;transform:translateY(18px);}to{opacity:1;transform:translateY(0);}}
        @keyframes blip{0%,100%{opacity:0.25;transform:scale(0.85);}50%{opacity:1;transform:scale(1);}}
        @keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(-10px) scale(0.94);}to{opacity:1;transform:translateX(-50%) translateY(0) scale(1);}}
        @keyframes modalUp{from{transform:translateY(100%);opacity:0;}to{transform:translateY(0);opacity:1;}}
        @keyframes flamePulse{0%{transform:scale(1);}40%{transform:scale(1.5);}100%{transform:scale(1);}}
        @keyframes floatUp{0%{opacity:1;transform:translateX(-50%) translateY(0);}100%{opacity:0;transform:translateX(-50%) translateY(-22px);}}
        @keyframes pillFade{from{opacity:0;transform:translateX(-50%) translateY(-6px);}to{opacity:1;transform:translateX(-50%) translateY(0);}}
        @keyframes ringIn{from{stroke-dasharray:0 340;}to{}}
        @keyframes tickDraw{
          0%  {stroke-dashoffset:28;opacity:0;}
          55% {stroke-dashoffset:0;opacity:1;}
          75% {transform:scale(1.22);}
          100%{transform:scale(1);}
        }
        @keyframes boxGlow{
          0%  {box-shadow:0 0 0 rgba(201,146,42,0);}
          50% {box-shadow:0 0 20px rgba(201,146,42,0.75);}
          100%{box-shadow:0 0 10px rgba(201,146,42,0.35);}
        }
        @keyframes rippleBurst{
          0%  {transform:scale(0.4);opacity:0.8;}
          100%{transform:scale(2.6);opacity:0;}
        }
        @keyframes cardComplete{
          0%  {background:${C.card};}
          40% {background:rgba(201,146,42,0.08);}
          100%{background:${C.card};}
        }
        @keyframes fabPop{0%{transform:scale(1);}50%{transform:scale(1.18);}100%{transform:scale(1);}}
        @keyframes navPop{0%{transform:translateY(0);}40%{transform:translateY(-4px);}100%{transform:translateY(0);}}
        .tc{transition:background 0.18s,border-color 0.18s,opacity 0.2s;}
        .tc:hover{background:${C.cardHover} !important;}
        .fab{transition:all 0.22s cubic-bezier(0.34,1.56,0.64,1) !important;}
        .fab:hover{transform:scale(1.08) !important;box-shadow:0 10px 40px rgba(201,146,42,0.65) !important;}
        .fab:active{transform:scale(0.92) !important;animation:fabPop 0.3s ease;}
        .chip:hover{border-color:${C.accent} !important;color:${C.accentBright} !important;background:${C.accentDim} !important;}
        .chip:active{transform:scale(0.96);}
        .sbtn:hover{background:${C.accentMid} !important;}
        .nbtn{flex:1;padding:10px 4px 8px;border:none;cursor:pointer;background:transparent;display:flex;flex-direction:column;align-items:center;gap:3px;transition:color 0.18s;}
        .nbtn:active .nbtn-icon{animation:navPop 0.3s ease;}
        .cb-ghost{opacity:0;transition:opacity 0.18s;}
        .cb-wrap:hover .cb-ghost{opacity:0.3;}
      `}</style>

      {toast && (
        <div
          style={{
            position: "fixed",
            top: 16,
            left: "50%",
            transform: "translateX(-50%)",
            background: C.card,
            border: `1px solid ${C.cardBorder}`,
            padding: "9px 18px",
            borderRadius: 8,
            zIndex: 9998,
            fontFamily: FA,
            fontSize: 11,
            color: C.textSub,
            animation: "toastIn 0.22s ease",
            whiteSpace: "nowrap",
            letterSpacing: "0.05em",
          }}
        >
          {toast}
        </div>
      )}

      {tab === "today" && scrolled && (
        <div
          style={{
            position: "fixed",
            top: 70,
            left: "50%",
            transform: "translateX(-50%)",
            background: C.card,
            border: `1px solid ${C.cardBorder}`,
            padding: "6px 16px",
            borderRadius: 20,
            zIndex: 500,
            fontFamily: FA,
            fontSize: 9,
            color: C.textSub,
            letterSpacing: "0.1em",
            animation: "pillFade 0.25s ease",
            boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
            backdropFilter: "blur(10px)",
            whiteSpace: "nowrap",
          }}
        >
          {dateStr} · {done}/{tasks.length} DONE
        </div>
      )}

      <div
        style={{
          flexShrink: 0,
          padding: "48px 18px 12px",
          background: C.bg2,
          borderBottom: `1px solid ${C.line}`,
          opacity: ready ? 1 : 0,
          transition: "opacity 0.4s",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <div>
            <div
              style={{
                fontFamily: FA,
                fontSize: 10,
                color: C.textDim,
                letterSpacing: "0.12em",
                marginBottom: 3,
              }}
            >
              {new Date().getHours() < 12
                ? "GOOD MORNING"
                : new Date().getHours() < 17
                  ? "GOOD AFTERNOON"
                  : "GOOD EVENING"}
            </div>
            <div
              style={{
                fontFamily: FS,
                fontStyle: "italic",
                fontSize: 20,
                fontWeight: 600,
                color: C.text,
                letterSpacing: "-0.3px",
                lineHeight: 1,
              }}
            >
              {username}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, letterSpacing: "0.08em" }}>{dateStr}</div>
            </div>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "linear-gradient(135deg,#b8822a,#7a4f1a)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FA,
                fontSize: 14,
                fontWeight: 700,
                color: "white",
                boxShadow: `0 2px 12px rgba(201,146,42,0.35)`,
                flexShrink: 0,
              }}
            >
              {username[0]?.toUpperCase()}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 22,
              height: 22,
              background: C.accent,
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: `0 2px 10px rgba(201,146,42,0.4)`,
            }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <div style={{ fontFamily: FA, fontSize: 13, fontWeight: 800, letterSpacing: "-0.5px", color: C.textDim }}>
            Do<span style={{ color: C.accent }}>It</span>
            <span style={{ color: C.textDim, fontWeight: 300 }}>!</span>
          </div>
        </div>
      </div>

      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", opacity: ready ? 1 : 0, transition: "opacity 0.35s 0.1s" }}>
        <div style={{ padding: "16px 18px 100px" }}>
          {tab === "today" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 10 }}>
                <div>
                  <div style={{ fontFamily: FS, fontStyle: "italic", fontSize: 21, fontWeight: 600, lineHeight: 1 }}>Today</div>
                  <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, marginTop: 5, letterSpacing: "0.1em" }}>
                    {done}/{tasks.length} TASKS · {pct}% COMPLETE
                  </div>
                </div>
                <div style={{ fontFamily: FA, fontSize: 32, fontWeight: 800, color: C.accentBright, letterSpacing: "-2px", lineHeight: 1 }}>{pct}%</div>
              </div>

              <div style={{ height: 2, background: C.line, borderRadius: 2, marginBottom: 18 }}>
                <div
                  style={{
                    height: "100%",
                    width: `${pct}%`,
                    background: `linear-gradient(90deg,${C.accent},${C.accentBright})`,
                    borderRadius: 2,
                    transition: "width 0.9s cubic-bezier(0.22,1,0.36,1)",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 18 }}>
                <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "11px 12px" }}>
                  <StreakFlame streak={streak} justIncreased={streakFlash} />
                </div>
                {[
                  { l: "FOCUS", v: "2.5h", c: C.accentBright },
                  { l: "SCORE", v: "847", c: C.green },
                ].map((m) => (
                  <div key={m.l} style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "11px 12px" }}>
                    <div style={{ fontFamily: FA, fontSize: 19, fontWeight: 800, color: m.c, letterSpacing: "-1px", lineHeight: 1 }}>{m.v}</div>
                    <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, marginTop: 5, letterSpacing: "0.12em" }}>{m.l}</div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  background: C.accentDim,
                  border: `1px solid ${C.accent}30`,
                  borderRadius: 10,
                  padding: "12px 14px",
                  marginBottom: 20,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div style={{ position: "absolute", top: 0, left: 0, width: 2, height: "100%", background: C.accent, opacity: 0.6 }} />
                <div style={{ paddingLeft: 10 }}>
                  <div style={{ fontFamily: FS, fontStyle: "italic", fontSize: 12, color: C.text, lineHeight: 1.7 }}>
                    "{quote.q}"
                  </div>
                  <div style={{ fontFamily: FA, fontSize: 9, color: C.accentBright, marginTop: 6, letterSpacing: "0.08em" }}>— {quote.a}</div>
                </div>
              </div>

              {conflicts.size > 0 && (
                <div
                  style={{
                    background: C.amberDim,
                    border: `1px solid ${C.amber}50`,
                    borderRadius: 9,
                    padding: "9px 13px",
                    marginBottom: 14,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={C.amber} strokeWidth="2.5" strokeLinecap="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <div style={{ fontFamily: FA, fontSize: 10, color: C.amber, letterSpacing: "0.04em" }}>
                    {conflicts.size} task{conflicts.size > 1 ? "s" : ""} have overlapping time slots
                  </div>
                </div>
              )}

              <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.16em", marginBottom: 12 }}>── SCHEDULE</div>

              {sorted.map((task) => (
                <SwipeableTask
                  key={task.id}
                  task={task}
                  onDelete={deleteTask}
                  onToggle={toggleTask}
                  justCompleted={justCompleted === task.id}
                  hasConflict={conflicts.has(task.id)}
                />
              ))}
            </div>
          )}

          {tab === "stats" && (
            <div>
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontFamily: FS, fontStyle: "italic", fontSize: 21, fontWeight: 600 }}>Analytics</div>
                <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, marginTop: 5, letterSpacing: "0.1em" }}>PAST 7 DAYS</div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                {[
                  { l: "COMPLETED", v: "42", c: C.green, s: "tasks" },
                  { l: "RATE", v: "74%", c: C.accentBright, s: "completion" },
                  { l: "STREAK", v: `${streak}d`, c: C.amber, s: "current run" },
                  { l: "ON-TIME", v: "68%", c: C.rose, s: "delivery" },
                ].map((s) => (
                  <div key={s.l} style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "14px" }}>
                    <div style={{ fontFamily: FA, fontSize: 24, fontWeight: 800, color: s.c, letterSpacing: "-1.5px", lineHeight: 1 }}>{s.v}</div>
                    <div style={{ fontFamily: FA, fontSize: 8, color: C.textSub, marginTop: 5, fontWeight: 600, letterSpacing: "0.1em" }}>{s.l}</div>
                    <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, marginTop: 2 }}>{s.s}</div>
                  </div>
                ))}
              </div>

              <PriorityRings tasks={tasks} />

              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "14px", marginBottom: 10 }}>
                <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.16em", marginBottom: 14 }}>── WEEKLY OVERVIEW</div>
                <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 62 }}>
                  {WEEK.map((d, i) => {
                    const isTd = i === (new Date().getDay() + 6) % 7;
                    return (
                      <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                        <div style={{ width: "100%", height: 50, background: C.line, borderRadius: 3, position: "relative", overflow: "hidden" }}>
                          <div
                            style={{
                              position: "absolute",
                              bottom: 0,
                              width: "100%",
                              height: `${d.v * 100}%`,
                              background: isTd ? `linear-gradient(0deg,${C.accent},${C.accentBright})` : C.cardBorder,
                              borderRadius: "2px 2px 0 0",
                              transition: "height 0.7s cubic-bezier(0.22,1,0.36,1)",
                            }}
                          />
                        </div>
                        <div style={{ fontFamily: FA, fontSize: 9, color: isTd ? C.accentBright : C.textDim, fontWeight: isTd ? 700 : 400 }}>{d.d}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "14px", marginBottom: 10, display: "flex", gap: 16, alignItems: "center" }}>
                <div style={{ position: "relative", width: 78, height: 78, flexShrink: 0 }}>
                  <svg width="78" height="78" viewBox="0 0 120 120" style={{ transform: "rotate(-90deg)" }}>
                    <circle cx="60" cy="60" r="46" fill="none" stroke={C.line} strokeWidth="10" />
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke={C.accent}
                      strokeWidth="10"
                      strokeDasharray={`${74 * 2.89} 289`}
                      strokeLinecap="round"
                      style={{ filter: `drop-shadow(0 0 6px ${C.accent}60)` }}
                    />
                  </svg>
                  <div
                    style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FA, fontSize: 16, fontWeight: 800, color: C.accentBright, letterSpacing: "-1px" }}
                  >
                    74%
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  {[
                    { l: "Completed", v: 42, c: C.accent },
                    { l: "Missed", v: 12, c: C.rose },
                    { l: "Deferred", v: 3, c: C.amber },
                  ].map((item) => (
                    <div key={item.l} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 9 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <div style={{ width: 5, height: 5, borderRadius: "50%", background: item.c }} />
                        <span style={{ fontFamily: FA, fontSize: 11, color: C.textSub }}>{item.l}</span>
                      </div>
                      <span style={{ fontFamily: FA, fontSize: 12, fontWeight: 700, color: item.c }}>{item.v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {(() => {
                const now = new Date();
                const year = now.getFullYear();
                const month = now.getMonth();
                const monthName = now.toLocaleString("en-US", { month: "long" }).toUpperCase();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                const firstDow = new Date(year, month, 1).getDay();
                const levels = Array.from({ length: daysInMonth }, (_, i) => {
                  const d = i + 1;
                  if (d > now.getDate()) return -1;
                  const seed = (d * 13 + month * 7) % 10;
                  return seed < 2 ? 0 : seed < 4 ? 1 : seed < 7 ? 2 : 3;
                });
                const cellColors = ["#1e1b12", "rgba(201,146,42,0.18)", "rgba(201,146,42,0.48)", C.accentBright];
                const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];
                const cells: Array<number | null> = [];
                for (let b = 0; b < firstDow; b += 1) cells.push(null);
                for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
                const rows: Array<Array<number | null>> = [];
                for (let r = 0; r < Math.ceil(cells.length / 7); r += 1) rows.push(cells.slice(r * 7, r * 7 + 7));
                return (
                  <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "14px", marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                      <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.16em" }}>── {monthName} HEATMAP</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim }}>less</div>
                        {cellColors.map((col, i) => (
                          <div key={i} style={{ width: 8, height: 8, borderRadius: 2, background: col, border: `1px solid ${C.cardBorder}` }} />
                        ))}
                        <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim }}>more</div>
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 3, marginBottom: 4 }}>
                      {dayLabels.map((d, i) => (
                        <div key={i} style={{ fontFamily: FA, fontSize: 8, color: C.textDim, textAlign: "center" }}>{d}</div>
                      ))}
                    </div>
                    {rows.map((row, ri) => (
                      <div key={ri} style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 3, marginBottom: 3 }}>
                        {Array.from({ length: 7 }).map((_, ci) => {
                          const day = row[ci];
                          if (!day) return <div key={ci} style={{ aspectRatio: "1", borderRadius: 3 }} />;
                          const lvl = levels[day - 1];
                          const isToday = day === now.getDate();
                          const isFuture = lvl === -1;
                          return (
                            <div
                              key={ci}
                              style={{
                                aspectRatio: "1",
                                borderRadius: 3,
                                background: isFuture ? "transparent" : cellColors[lvl],
                                border: isToday
                                  ? `1.5px solid ${C.accentBright}`
                                  : isFuture
                                    ? `1px dashed ${C.cardBorder}`
                                    : `1px solid transparent`,
                                boxShadow: isToday ? `0 0 6px rgba(201,146,42,0.45)` : "none",
                              }}
                            />
                          );
                        })}
                      </div>
                    ))}
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.line}` }}>
                      {[
                        { l: "Active days", v: levels.filter((x) => x > 0).length },
                        { l: "Perfect days", v: levels.filter((x) => x === 3).length },
                        { l: "Missed days", v: levels.filter((x) => x === 0).length },
                      ].map((s) => (
                        <div key={s.l} style={{ textAlign: "center" }}>
                          <div style={{ fontFamily: FA, fontSize: 15, fontWeight: 800, color: C.accentBright, letterSpacing: "-0.5px" }}>{s.v}</div>
                          <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, marginTop: 2, letterSpacing: "0.06em" }}>{s.l.toUpperCase()}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "14px" }}>
                <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.16em", marginBottom: 14 }}>── AI INSIGHTS</div>
                {[
                  "Peak output: 19:00–21:00 and 09:00–11:00 daily.",
                  "Best day: Thursday — 100% completion.",
                  "Morning productivity ↓15% vs last week.",
                  "3 tasks from a personal weekly best.",
                ].map((ins, i, arr) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", paddingBottom: i < arr.length - 1 ? 11 : 0, marginBottom: i < arr.length - 1 ? 11 : 0, borderBottom: i < arr.length - 1 ? `1px solid ${C.line}` : "none" }}>
                    <div style={{ width: 3, height: 3, borderRadius: "50%", background: C.accent, marginTop: 6, flexShrink: 0 }} />
                    <div style={{ fontFamily: FA, fontSize: 11, color: C.textSub, lineHeight: 1.75 }}>{ins}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "focus" && (
            <div>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: FS, fontStyle: "italic", fontSize: 21, fontWeight: 600 }}>Focus</div>
                <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, marginTop: 5, letterSpacing: "0.1em" }}>POMODORO · DEEP WORK</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 24 }}>
                {[
                  { id: "focus", l: "Focus", m: 25 },
                  { id: "short", l: "Short", m: 5 },
                  { id: "long", l: "Long", m: 15 },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => {
                      setFocusMode(mode.id);
                      setFocusTime(mode.m * 60);
                      setFocusRun(false);
                    }}
                    style={{
                      background: focusMode === mode.id ? C.accentDim : C.card,
                      border: `1px solid ${focusMode === mode.id ? C.accent : C.cardBorder}`,
                      borderRadius: 10,
                      padding: "11px 6px",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontFamily: FA, fontSize: 11, fontWeight: 600, color: focusMode === mode.id ? C.accentBright : C.textSub }}>{mode.l}</div>
                    <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, marginTop: 3 }}>{mode.m}:00</div>
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 24 }}>
                <div style={{ position: "relative", width: 176, height: 176 }}>
                  <svg width="176" height="176" viewBox="0 0 120 120" style={{ transform: "rotate(-90deg)" }}>
                    <circle cx="60" cy="60" r={r} fill="none" stroke={C.line} strokeWidth="4" />
                    <circle
                      cx="60"
                      cy="60"
                      r={r}
                      fill="none"
                      stroke={C.accent}
                      strokeWidth="4"
                      strokeDasharray={`${focusPct * circ} ${circ}`}
                      strokeLinecap="round"
                      style={{ transition: "stroke-dasharray 1s linear", filter: focusRun ? `drop-shadow(0 0 10px ${C.accent})` : "none" }}
                    />
                  </svg>
                  <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                    <div style={{ fontFamily: FA, fontSize: 34, fontWeight: 800, letterSpacing: "-2px", color: C.text, lineHeight: 1 }}>{fmt(focusTime)}</div>
                    <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.14em", marginTop: 6 }}>REMAINING</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                  <button
                    onClick={() => setFocusRun((v) => !v)}
                    style={{
                      background: C.accent,
                      border: "none",
                      borderRadius: 10,
                      padding: "12px 26px",
                      cursor: "pointer",
                      fontFamily: FA,
                      fontSize: 12,
                      fontWeight: 700,
                      color: "white",
                      boxShadow: `0 4px 20px rgba(201,146,42,0.45)`,
                      letterSpacing: "0.06em",
                    }}
                  >
                    {focusRun ? "PAUSE" : "START"}
                  </button>
                  <button
                    onClick={() => {
                      setFocusTime(focusDur);
                      setFocusRun(false);
                    }}
                    style={{
                      background: C.card,
                      border: `1px solid ${C.cardBorder}`,
                      borderRadius: 10,
                      padding: "12px 18px",
                      cursor: "pointer",
                      fontFamily: FA,
                      fontSize: 12,
                      color: C.textSub,
                      letterSpacing: "0.06em",
                    }}
                  >
                    RESET
                  </button>
                </div>
              </div>
              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "14px" }}>
                <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.16em", marginBottom: 14 }}>── SESSION LOG</div>
                {[
                  { t: "Review Q2 roadmap deck", r: "09:00–09:25", ok: true },
                  { t: "Deep work block", r: "09:30–09:55", ok: true },
                  { t: "Read — 20 pages", r: "14:00–14:25", ok: false },
                ].map((s, i, arr) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: i < arr.length - 1 ? 11 : 0, marginBottom: i < arr.length - 1 ? 11 : 0, borderBottom: i < arr.length - 1 ? `1px solid ${C.line}` : "none" }}>
                    <div>
                      <div style={{ fontFamily: FA, fontSize: 12, color: C.text }}>{s.t}</div>
                      <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, marginTop: 3 }}>{s.r}</div>
                    </div>
                    <div style={{ fontFamily: FA, fontSize: 8, padding: "3px 9px", borderRadius: 5, background: s.ok ? C.greenDim : C.roseDim, color: s.ok ? C.green : C.rose, fontWeight: 700, letterSpacing: "0.06em" }}>
                      {s.ok ? "DONE" : "MISS"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "ai" && (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontFamily: FS, fontStyle: "italic", fontSize: 21, fontWeight: 600 }}>AI Assistant</div>
                <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, marginTop: 5, letterSpacing: "0.1em" }}>BEHAVIORAL ANALYSIS ENGINE</div>
              </div>
              <div style={{ display: "flex", gap: 7, overflowX: "auto", paddingBottom: 4, marginBottom: 14 }}>
                {[
                  "Optimize schedule",
                  "Analyze habits",
                  "Focus strategy",
                  "Weekly report",
                ].map((p) => (
                  <button
                    key={p}
                    className="chip"
                    onClick={() => setAiIn(p)}
                    style={{
                      flexShrink: 0,
                      background: C.card,
                      border: `1px solid ${C.cardBorder}`,
                      color: C.textSub,
                      padding: "6px 11px",
                      borderRadius: 7,
                      fontFamily: FA,
                      fontSize: 9,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      letterSpacing: "0.05em",
                      transition: "all 0.15s",
                    }}
                  >
                    {p.toUpperCase()}
                  </button>
                ))}
              </div>
              <div style={{ minHeight: 240, marginBottom: 12 }}>
                {msgs.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      marginBottom: 12,
                      display: "flex",
                      flexDirection: m.role === "user" ? "row-reverse" : "row",
                      gap: 8,
                      alignItems: "flex-end",
                      animation: "slideUp 0.3s ease both",
                    }}
                  >
                    {m.role === "ai" && (
                      <div style={{ width: 26, height: 26, borderRadius: 7, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                          <circle cx="12" cy="12" r="3" />
                          <line x1="12" y1="2" x2="12" y2="5" />
                          <line x1="12" y1="19" x2="12" y2="22" />
                          <line x1="2" y1="12" x2="5" y2="12" />
                          <line x1="19" y1="12" x2="22" y2="12" />
                        </svg>
                      </div>
                    )}
                    <div
                      style={{
                        maxWidth: "80%",
                        padding: "10px 13px",
                        borderRadius: m.role === "user" ? "12px 12px 3px 12px" : "12px 12px 12px 3px",
                        background: m.role === "user" ? C.accent : C.card,
                        border: m.role === "ai" ? `1px solid ${C.cardBorder}` : "none",
                        fontFamily: FA,
                        fontSize: 11,
                        lineHeight: 1.8,
                        color: m.role === "user" ? "white" : C.textSub,
                      }}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {aiTyping && (
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 12 }}>
                    <div style={{ width: 26, height: 26, borderRadius: 7, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                        <circle cx="12" cy="12" r="3" />
                        <line x1="12" y1="2" x2="12" y2="5" />
                      </svg>
                    </div>
                    <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: "12px 12px 12px 3px", padding: "12px 16px", display: "flex", gap: 5 }}>
                      {[0, 1, 2].map((j) => (
                        <div key={j} style={{ width: 4, height: 4, borderRadius: "50%", background: C.textDim, animation: `blip 1.2s ${j * 0.18}s ease-in-out infinite` }} />
                      ))}
                    </div>
                  </div>
                )}
                <div ref={chatEnd} />
              </div>
              <div style={{ display: "flex", gap: 8, background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "6px 6px 6px 13px", alignItems: "center" }}>
                <input
                  value={aiIn}
                  onChange={(e) => setAiIn(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendAI()}
                  placeholder="Query the system..."
                  style={{ flex: 1, background: "transparent", border: "none", color: C.text, fontFamily: FA, fontSize: 12, outline: "none" }}
                />
                <button
                  onClick={sendAI}
                  className="sbtn"
                  style={{
                    background: C.accentDim,
                    border: `1px solid ${C.accent}40`,
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all 0.15s",
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.accentBright} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {tab === "settings" && (
            <div>
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontFamily: FS, fontStyle: "italic", fontSize: 21, fontWeight: 600 }}>Settings</div>
              </div>
              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: "14px 16px", marginBottom: 10, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: "linear-gradient(135deg,#b8822a,#7a4f1a)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FA, fontSize: 15, fontWeight: 700, color: "white", flexShrink: 0 }}>{username[0]?.toUpperCase()}</div>
                <div>
                  <div style={{ fontFamily: FA, fontSize: 12, fontWeight: 600, color: C.text }}>{username}</div>
                  <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, marginTop: 2 }}>alex@example.com</div>
                </div>
                <div style={{ marginLeft: "auto", fontFamily: FA, fontSize: 8, color: C.accentBright, background: C.accentDim, padding: "4px 9px", borderRadius: 6, fontWeight: 700, letterSpacing: "0.1em" }}>PRO</div>
              </div>
              {settingsGroups.map((group) => (
                <div key={group.s} style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, overflow: "hidden", marginBottom: 10 }}>
                  <div style={{ padding: "11px 16px 8px", fontFamily: FA, fontSize: 8, fontWeight: 700, color: C.textDim, letterSpacing: "0.16em" }}>{group.s}</div>
                  {group.items.map((item) => (
                    <div key={item.l} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderTop: `1px solid ${C.line}` }}>
                      <div>
                        <div style={{ fontFamily: FA, fontSize: 12, color: item.danger ? C.rose : C.text, fontWeight: 500 }}>{item.l}</div>
                        <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, marginTop: 2 }}>{item.sub}</div>
                      </div>
                      {item.tog && (
                        <div style={{ width: 36, height: 20, borderRadius: 10, background: item.on ? C.accent : C.line, cursor: "pointer", position: "relative", flexShrink: 0 }}>
                          <div style={{ position: "absolute", top: 2, left: item.on ? 18 : 2, width: 16, height: 16, borderRadius: "50%", background: "white", transition: "left 0.2s" }} />
                        </div>
                      )}
                      {item.act && (
                        <button style={{ fontFamily: FA, fontSize: 9, color: C.accentBright, background: C.accentDim, border: `1px solid ${C.accent}30`, padding: "5px 11px", borderRadius: 7, cursor: "pointer", fontWeight: 600, letterSpacing: "0.05em" }}>{item.act}</button>
                      )}
                      {item.arr && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.textDim} strokeWidth="2" strokeLinecap="round">
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      )}
                      {item.dot && <div style={{ width: 18, height: 18, borderRadius: 5, background: C.accent, cursor: "pointer" }} />}
                    </div>
                  ))}
                </div>
              ))}
              <div style={{ textAlign: "center", padding: "16px 0 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ fontFamily: FA, fontSize: 9, color: C.textDim, letterSpacing: "0.1em" }}>DoIt! v1.0 · Built with precision</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 20, height: 1, background: C.textDim, opacity: 0.3 }} />
                  <div style={{ fontFamily: FS, fontStyle: "italic", fontSize: 11, color: C.textDim }}>
                    crafted by <span style={{ color: C.accentBright, fontWeight: 600, fontStyle: "normal", letterSpacing: "0.08em" }}>Dhrona</span>
                  </div>
                  <div style={{ width: 20, height: 1, background: C.textDim, opacity: 0.3 }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {tab === "today" && (
        <button
          className="fab"
          onClick={() => setModal(true)}
          style={{
            position: "fixed",
            bottom: 68,
            right: 18,
            width: 46,
            height: 46,
            borderRadius: 12,
            background: C.accent,
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 6px 26px rgba(201,146,42,0.50)`,
            zIndex: 100,
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      )}

      <div style={{ flexShrink: 0, background: C.bg2, borderTop: `1px solid ${C.line}`, zIndex: 200 }}>
        <div style={{ display: "flex", paddingBottom: 4 }}>
          {[
            {
              id: "today",
              l: "TODAY",
              icon: (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              ),
            },
            {
              id: "stats",
              l: "STATS",
              icon: (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              ),
            },
            {
              id: "focus",
              l: "FOCUS",
              icon: (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15 15" />
                </svg>
              ),
            },
            {
              id: "ai",
              l: "AI",
              icon: (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <line x1="12" y1="2" x2="12" y2="5" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                  <line x1="2" y1="12" x2="5" y2="12" />
                  <line x1="19" y1="12" x2="22" y2="12" />
                </svg>
              ),
            },
            {
              id: "settings",
              l: "CFG",
              icon: (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l-.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              ),
            },
          ].map((n) => (
            <button key={n.id} className="nbtn" onClick={() => setTab(n.id)} style={{ color: tab === n.id ? C.accentBright : C.textDim }}>
              {n.icon}
              <div style={{ fontFamily: FA, fontSize: 7, fontWeight: tab === n.id ? 700 : 500, letterSpacing: "0.1em" }}>{n.l}</div>
              {tab === n.id && <div style={{ width: 12, height: 1.5, background: C.accent, borderRadius: 1 }} />}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7, paddingBottom: 10 }}>
          <div style={{ width: 18, height: 1, background: C.textDim, opacity: 0.25 }} />
          <div style={{ fontFamily: FS, fontStyle: "italic", fontSize: 10, color: C.textDim, letterSpacing: "0.03em" }}>
            crafted by <span style={{ color: C.accentBright, fontStyle: "normal", fontWeight: 600, letterSpacing: "0.08em" }}>Dhrona</span>
          </div>
          <div style={{ width: 18, height: 1, background: C.textDim, opacity: 0.25 }} />
        </div>
      </div>

      {modal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.72)",
            zIndex: 300,
            display: "flex",
            alignItems: "flex-end",
            backdropFilter: "blur(8px)",
          }}
          onClick={(e) => e.target === e.currentTarget && setModal(false)}
        >
          <div
            style={{
              background: C.surface,
              borderRadius: "18px 18px 0 0",
              padding: "20px 18px 28px",
              width: "100%",
              border: `1px solid ${C.cardBorder}`,
              borderBottom: "none",
              animation: "modalUp 0.3s cubic-bezier(0.22,1,0.36,1) both",
            }}
          >
            <div style={{ width: 30, height: 3, background: C.cardBorder, borderRadius: 2, margin: "0 auto 18px" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div style={{ fontFamily: FA, fontSize: 13, fontWeight: 800, letterSpacing: "0.04em" }}>NEW TASK</div>
              <button onClick={() => setModal(false)} style={{ background: C.card, border: `1px solid ${C.cardBorder}`, width: 28, height: 28, borderRadius: 7, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={C.textDim} strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              <input value={nt.title} onChange={(e) => setNt({ ...nt, title: e.target.value })} placeholder="Task title" style={{ ...inp, fontSize: 13, fontWeight: 500 }} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.12em", marginBottom: 6 }}>TIME</div>
                  <input type="time" value={nt.time} onChange={(e) => setNt({ ...nt, time: e.target.value })} style={{ ...inp, colorScheme: "dark" }} />
                </div>
                <div>
                  <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.12em", marginBottom: 6 }}>PRIORITY</div>
                  <select value={nt.priority} onChange={(e) => setNt({ ...nt, priority: e.target.value })} style={{ ...inp, appearance: "none" }}>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <div style={{ fontFamily: FA, fontSize: 8, color: C.textDim, letterSpacing: "0.12em", marginBottom: 8 }}>TYPE</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {["one-time", "daily", "recurring", "habit"].map((type) => (
                    <button
                      key={type}
                      onClick={() => setNt({ ...nt, type })}
                      style={{
                        padding: "6px 11px",
                        borderRadius: 7,
                        border: `1px solid ${nt.type === type ? C.accent : C.cardBorder}`,
                        background: nt.type === type ? C.accentDim : "transparent",
                        color: nt.type === type ? C.accentBright : C.textSub,
                        fontFamily: FA,
                        fontSize: 10,
                        fontWeight: 600,
                        cursor: "pointer",
                        letterSpacing: "0.03em",
                        transition: "all 0.15s",
                      }}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <textarea value={nt.notes} onChange={(e) => setNt({ ...nt, notes: e.target.value })} placeholder="Notes (optional)" rows={2} style={{ ...inp, resize: "none" }} />
              <button onClick={addTask} style={{ background: C.accent, border: "none", borderRadius: 10, padding: "13px", cursor: "pointer", fontFamily: FA, fontSize: 12, fontWeight: 700, color: "white", letterSpacing: "0.08em", boxShadow: `0 4px 18px rgba(201,146,42,0.40)` }}>
                ADD TASK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
