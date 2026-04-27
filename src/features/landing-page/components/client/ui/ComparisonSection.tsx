"use client";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const ROWS = [
  { feature: "ポモドーロタイマー", pomovue: true, toggl: false, notion: false, forest: true },
  { feature: "タスク管理（かんばん）", pomovue: true, toggl: false, notion: true, forest: false },
  { feature: "作業時間の自動記録", pomovue: true, toggl: true, notion: false, forest: false },
  { feature: "週次レビュー", pomovue: true, toggl: false, notion: false, forest: false },
  { feature: "計画 vs 実績の比較", pomovue: true, toggl: false, notion: false, forest: false },
  { feature: "無料で利用可能", pomovue: true, toggl: true, notion: true, forest: false },
];

function Check() {
  return <span className="lp-comparison__check">&#10003;</span>;
}

function Cross() {
  return <span className="lp-comparison__cross">&mdash;</span>;
}

export function ComparisonSection() {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">他のツールとの違い</h2>
        <p className="lp-section__subheading">
          Pomovue は「集中」と「振り返り」を一つのアプリで完結できる、 唯一のタイムトラッカーです。
        </p>
        <div className="lp-comparison__table-wrap">
          <table className="lp-comparison__table">
            <thead>
              <tr>
                <th>機能</th>
                <th className="lp-comparison__highlight">Pomovue</th>
                <th>Toggl</th>
                <th>Notion</th>
                <th>Forest</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.feature}>
                  <td>{row.feature}</td>
                  <td>{row.pomovue ? <Check /> : <Cross />}</td>
                  <td>{row.toggl ? <Check /> : <Cross />}</td>
                  <td>{row.notion ? <Check /> : <Cross />}</td>
                  <td>{row.forest ? <Check /> : <Cross />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
