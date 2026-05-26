type Props = {
  emoji: string;
};

/** Step 1 / Step 5 / 完了画面で使う、丸い絵文字バッジ（外周リング + 拡大アニメーション）*/
export const HeroEmoji = ({ emoji }: Props) => (
  <div className="bg-primary/15 ring-primary/20 animate-in zoom-in-50 mx-auto mb-7 flex h-24 w-24 items-center justify-center rounded-full text-5xl ring-8 duration-500 ease-out">
    {emoji}
  </div>
);
