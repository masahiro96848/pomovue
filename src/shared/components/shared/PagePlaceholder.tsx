// 画面移行が済むまでの暫定表示。各ルートの実画面ができ次第、薄い shell に差し替える。
export const PagePlaceholder = ({ title }: { title: string }) => (
  <div className="flex min-h-dvh items-center justify-center text-lg">{title}（準備中）</div>
);
