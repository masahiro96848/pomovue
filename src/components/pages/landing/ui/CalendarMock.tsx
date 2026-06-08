import {
  PiCaretDownBold,
  PiCaretLeftBold,
  PiCaretRightBold,
  PiPlusBold,
  PiTargetBold,
  PiTrayBold,
} from "react-icons/pi";

const HOUR_PX = 46;
const HOURS = ["8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"] as const;

type CalBlock = {
  title: string;
  color: string;
  top: number;
  height: number;
  time: string;
  pomo?: string;
  high?: boolean;
};

// 実アプリのゴールカラーパレット（GoalFormModal の COLORS と一致）
const BLOCKS: CalBlock[] = [
  {
    title: "朝の英語学習",
    color: "#3b82f6",
    top: 0,
    height: 44,
    time: "8:00 – 9:00",
    pomo: "2/2",
  },
  {
    title: "資格の勉強",
    color: "#8b5cf6",
    top: 69,
    height: 66,
    time: "9:30 – 11:00",
    pomo: "1/3",
    high: true,
  },
  { title: "読書", color: "#f59e0b", top: 161, height: 32, time: "11:30 – 12:15" },
  { title: "ブログを書く", color: "#10b981", top: 230, height: 44, time: "13:00 – 14:00" },
  { title: "家計の見直し", color: "#ec4899", top: 288, height: 32, time: "14:15 – 15:00" },
];

const NOW_TOP = 150;

type InboxItem = { title: string; goal?: string; color?: string; high?: boolean };

const INBOX: InboxItem[] = [
  { title: "日記を書く", goal: "習慣", color: "#f59e0b" },
  { title: "部屋の片付け" },
  { title: "副業の作業", goal: "自己投資", color: "#f97316", high: true },
];

const WindowChrome = () => (
  <div className="lp-preview__header">
    <span className="lp-preview__dot" style={{ backgroundColor: "#ef4444" }} />
    <span className="lp-preview__dot" style={{ backgroundColor: "#eab308" }} />
    <span className="lp-preview__dot" style={{ backgroundColor: "#22c55e" }} />
    <span className="lp-preview__title-bar">Growvie - カレンダー</span>
  </div>
);

const CalendarToolbar = () => (
  <div className="lp-cal__toolbar">
    <div className="lp-cal__nav">
      <span className="lp-cal__nav-btn">
        <PiCaretLeftBold />
      </span>
      <span className="lp-cal__today">今日</span>
      <span className="lp-cal__nav-btn">
        <PiCaretRightBold />
      </span>
    </div>
    <span className="lp-cal__range">5月13日 (火)</span>
    <div className="lp-preview__segment">
      <span className="lp-preview__segment-btn lp-preview__segment-btn--active">Today</span>
      <span className="lp-preview__segment-btn">3 日</span>
    </div>
  </div>
);

const WeeklyGoalBar = () => (
  <div className="lp-cal__banner">
    <PiTargetBold className="lp-cal__banner-icon" />
    <span className="lp-cal__banner-label">週間目標</span>
    <span className="lp-cal__banner-count">1/3 達成</span>
    <PiCaretDownBold className="lp-cal__banner-caret" />
  </div>
);

const CalendarGrid = () => (
  <div className="lp-cal__grid">
    <div className="lp-cal__time-col">
      {HOURS.map((label) => (
        <div key={label} className="lp-cal__time-cell" style={{ height: `${HOUR_PX}px` }}>
          {label}
        </div>
      ))}
    </div>

    <div className="lp-cal__day-col">
      {HOURS.map((label) => (
        <div key={label} className="lp-cal__hour-line" style={{ height: `${HOUR_PX}px` }} />
      ))}

      {BLOCKS.map((block) => (
        <div
          key={block.title}
          className="lp-cal__block"
          style={{
            top: `${block.top}px`,
            height: `${block.height}px`,
            backgroundColor: block.color,
          }}
        >
          <div className="lp-cal__block-row">
            {block.high && <span className="lp-cal__block-pri">高</span>}
            <span className="lp-cal__block-title">{block.title}</span>
            <span className="lp-cal__block-time">{block.time}</span>
            {block.pomo && <span className="lp-cal__block-pomo">🍅 {block.pomo}</span>}
          </div>
        </div>
      ))}

      <div className="lp-cal__nowline" style={{ top: `${NOW_TOP}px` }}>
        <span className="lp-cal__nowline-dot" />
        <span className="lp-cal__nowline-time">11:15</span>
      </div>
    </div>
  </div>
);

const InboxPane = () => (
  <aside className="lp-cal__inbox">
    <div className="lp-cal__inbox-header">
      <PiTrayBold className="lp-cal__inbox-tray" />
      <span className="lp-cal__inbox-title">インボックス</span>
      <span className="lp-cal__inbox-count">{INBOX.length}</span>
    </div>
    <div className="lp-cal__inbox-list">
      {INBOX.map((item) => (
        <div key={item.title} className="lp-cal__inbox-card">
          <div className="lp-cal__inbox-card-top">
            {item.high && <span className="lp-cal__inbox-pri">高</span>}
            <span className="lp-cal__inbox-card-title">{item.title}</span>
          </div>
          {item.goal && (
            <span className="lp-cal__inbox-goal">
              <span className="lp-cal__inbox-dot" style={{ backgroundColor: item.color }} />
              {item.goal}
            </span>
          )}
        </div>
      ))}
    </div>
    <div className="lp-cal__inbox-add">
      <PiPlusBold />
      タスクを追加
    </div>
  </aside>
);

export const CalendarMock = ({ showInbox = false }: { showInbox?: boolean }) => (
  <div className="lp-cal">
    <WindowChrome />
    <div className="lp-cal__app">
      <CalendarToolbar />
      <WeeklyGoalBar />
      <div className="lp-cal__body">
        <CalendarGrid />
        {showInbox && <InboxPane />}
      </div>
    </div>
  </div>
);
