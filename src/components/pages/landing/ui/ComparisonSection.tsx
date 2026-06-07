import { useRevealOnScroll } from "../hooks/useRevealOnScroll";

const ROWS = [
  { feature: "ポモドーロタイマー", growvie: true, a: false, b: false, c: true },
  { feature: "タスク管理（かんばん）", growvie: true, a: false, b: true, c: false },
  { feature: "作業時間の自動記録", growvie: true, a: true, b: false, c: false },
  { feature: "週次レビュー", growvie: true, a: false, b: false, c: false },
  { feature: "計画 vs 実績の比較", growvie: true, a: false, b: false, c: false },
  { feature: "成長の可視化", growvie: true, a: false, b: false, c: false },
  { feature: "無料で利用可能", growvie: true, a: true, b: true, c: false },
];

const Check = () => <span className="lp-comparison__check">&#10003;</span>;

const Cross = () => <span className="lp-comparison__cross">&mdash;</span>;

export const ComparisonSection = () => {
  const ref = useRevealOnScroll();

  return (
    <section className="lp-section lp-section--alt">
      <div ref={ref} className="lp-container lp-reveal">
        <h2 className="lp-section__heading">他のツールとの違い</h2>
        <p className="lp-section__subheading">
          集中・記録・振り返りまで一つのアプリで完結。
          <br className="lp-br" />
          だから「成長」までつながります。
        </p>
        <div className="lp-comparison__table-wrap">
          <table className="lp-comparison__table">
            <thead>
              <tr>
                <th>機能</th>
                <th className="lp-comparison__highlight">Growvie</th>
                <th>タイムトラッカー A</th>
                <th>タスク管理ツール B</th>
                <th>集中タイマー C</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.feature}>
                  <td>{row.feature}</td>
                  <td>{row.growvie ? <Check /> : <Cross />}</td>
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
