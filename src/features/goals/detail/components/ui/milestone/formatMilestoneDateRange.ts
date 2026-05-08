/**
 * マイルストーンの開始日・終了日から表示用の日付範囲文字列を生成する。
 * 両方 null の場合は null を返す。
 */
export const formatMilestoneDateRange = (
  startDate: string | null,
  endDate: string | null,
): string | null => {
  if (!startDate && !endDate) return null;

  const fmt = (iso: string): string => {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  const start = startDate ? fmt(startDate) : "";
  const end = endDate ? fmt(endDate) : "";

  if (start && end) return `${start} 〜 ${end}`;
  return start || `〜 ${end}`;
};
