"use client";

import { useRevealOnScroll } from "@features/landing-page/hooks/useRevealOnScroll";

const ROWS = [
  { feature: "ポモドーロタイマー", pomovue: true, a: false, b: false, c: true },
  { feature: "タスク管理（かんばん）", pomovue: true, a: false, b: true, c: false },
  { feature: "作業時間の自動記録", pomovue: true, a: true, b: false, c: false },
  { feature: "週次レビュー", pomovue: true, a: false, b: false, c: false },
  { feature: "計画 vs 実績の比較", pomovue: true, a: false, b: false, c: false },
  { feature: "無料で利用可能", pomovue: true, a: true, b: true, c: false },
];

const Check = () => {
  return <span className="lp-comparison__check">&#10003;</span>;
};

const Cross = () => {
  return <span className="lp-comparison__cross">&mdash;</span>;
};

export const ComparisonSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">他のツールとの違い</h2>
        <p className="lp-section__subheading">
          Pomovue は「集中」と「振り返り」を一つのアプリで完結できる、唯一のタイムトラッカーです。
        </p>
        <div className="lp-comparison__table-wrap">
          <table className="lp-comparison__table">
            <thead>
              <tr>
                <th>機能</th>
                <th className="lp-comparison__highlight">Pomovue</th>
                <th>タイムトラッカー A</th>
                <th>タスク管理ツール B</th>
                <th>集中タイマー C</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.feature}>
                  <td>{row.feature}</td>
                  <td>{row.pomovue ? <Check /> : <Cross />}</td>
                  <td>{row.a ? <Check /> : <Cross />}</td>
                  <td>{row.b ? <Check /> : <Cross />}</td>
                  <td>{row.c ? <Check /> : <Cross />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
