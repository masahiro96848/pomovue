// オンボーディングウィザード本体は Step 5 で実装する。
// 現時点ではリダイレクトガードの動作確認用にプレースホルダを表示する。
export function OnboardingPageTemplate() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-10">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold">オンボーディング</h1>
        <p className="mt-3 text-sm text-stone-500">
          ここに 5 ステップウィザードが入ります（Step 5 で実装予定）。
        </p>
      </div>
    </div>
  );
}
