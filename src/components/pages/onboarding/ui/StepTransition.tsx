import { useEffect, useState } from "react";

import { cn } from "@shared/lib/utils";

import type { StepDirection } from "../constants";

type Props = {
  direction: StepDirection;
  children: React.ReactNode;
};

// Step 切替時にフェード + 横スライドを再生するラッパー。
// 親が key={step} を渡すと step 切替で再マウントされ、アニメーションが再生される。
// 1. マウント直後は phase="entering"（opacity-0 + translate-x で「入る前」を描画）
// 2. 次フレームで phase="entered" に切替 → CSS transition が初期値→最終値を補間
export const StepTransition = ({ direction, children }: Props) => {
  const [phase, setPhase] = useState<"entering" | "entered">("entering");

  useEffect(() => {
    const rafId = requestAnimationFrame(() => setPhase("entered"));
    return () => cancelAnimationFrame(rafId);
  }, []);

  const enteringTranslate = direction === "forward" ? "translate-x-6" : "-translate-x-6";

  return (
    <div
      className={cn(
        "transition-all duration-500 ease-out",
        phase === "entering" ? `opacity-0 ${enteringTranslate}` : "translate-x-0 opacity-100",
      )}
    >
      {children}
    </div>
  );
};
