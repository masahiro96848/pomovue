"use client";

import { useEffect, useState } from "react";

import { cn } from "@shared/lib/utils";

type Direction = "forward" | "backward";

type Props = {
  direction: Direction;
  children: React.ReactNode;
};

/**
 * Step 切替時にフェード + 横スライドを再生するラッパー。
 * アニメーションライブラリを使わず、React state と Tailwind の transition で実現する。
 *
 * 仕組み:
 *   1. マウント直後は phase="entering"。opacity-0 + translate-x で「入る前」の見た目を初回描画
 *   2. useEffect 内の requestAnimationFrame で次フレームに phase="entered" へ切替
 *   3. CSS の transition-all duration-300 ease-out が初期値 → 最終値を補間する
 *
 * 親が key={state.step} を渡すと step 切替で再マウントされ、useState がリセットされて
 * アニメーションが再生される。direction で右→ / ←戻る の方向を切替える。
 */
export const StepTransition = ({ direction, children }: Props) => {
  const [phase, setPhase] = useState<"entering" | "entered">("entering");

  useEffect(() => {
    // 初回描画 (entering 状態) が完了してから next frame で entered に切替える。
    // これにより CSS transition がきっかり初期値 → 最終値の補間として動く。
    const rafId = requestAnimationFrame(() => setPhase("entered"));
    return () => cancelAnimationFrame(rafId);
  }, []);

  const enteringTranslate = direction === "forward" ? "translate-x-6" : "-translate-x-6";

  return (
    <div
      className={cn(
        "transition-all duration-300 ease-out",
        phase === "entering" ? `opacity-0 ${enteringTranslate}` : "translate-x-0 opacity-100",
      )}
    >
      {children}
    </div>
  );
};
