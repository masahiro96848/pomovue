import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./styles/globals.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("ルート要素 #root が見つかりません");
}

createRoot(rootElement).render(
  <StrictMode>
    <main className="flex min-h-dvh items-center justify-center text-lg">
      Pomovue — フロント基盤ブートストラップ完了
    </main>
  </StrictMode>,
);
