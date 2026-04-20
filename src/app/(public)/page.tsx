import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Momentio - 毎週、少しずつ、時間の使い方がうまくなる",
};

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <h1 className="text-4xl font-bold">Momentio</h1>
      <p className="mt-4 text-lg text-zinc-600">
        毎週、少しずつ、時間の使い方がうまくなる。
      </p>
    </div>
  );
}
