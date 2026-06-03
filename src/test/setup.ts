/**
 * Vitest グローバルセットアップ
 *
 * - @testing-library/jest-dom のカスタムマッチャーを有効化
 * - jsdom は HTMLDialogElement.showModal/close を未実装のため最小ポリフィルを当てる
 *   （native <dialog> を使う Modal をマウントするテストが落ちないように）
 */
import "@testing-library/jest-dom/vitest";

if (typeof HTMLDialogElement !== "undefined") {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
  }
  if (!HTMLDialogElement.prototype.show) {
    HTMLDialogElement.prototype.show = function () {
      this.open = true;
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function (returnValue?: string) {
      this.open = false;
      if (returnValue !== undefined) this.returnValue = returnValue;
      this.dispatchEvent(new Event("close"));
    };
  }
}
