"use client";

import { useState } from "react";

/**
 * 親から渡される値を初期値にしつつ、親側の値が変わった時だけ追従するローカル state。
 *
 * 用途: 楽観的 UI で「入力中の値はローカル管理。API レスポンスや
 * ロールバックで親 prop が変わったら追従」というパターン。
 *
 * React 推奨の render-phase setState パターンで実装しているため、
 * `react-hooks/set-state-in-effect` の警告も出ない。
 */
export const useSyncedState = <T>(value: T): [T, React.Dispatch<React.SetStateAction<T>>] => {
  const [state, setState] = useState<T>(value);
  const [prev, setPrev] = useState<T>(value);
  if (prev !== value) {
    setPrev(value);
    setState(value);
  }
  return [state, setState];
};
