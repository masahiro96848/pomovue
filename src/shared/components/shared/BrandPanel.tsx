import { PiSealCheckDuotone, PiTimerDuotone } from "react-icons/pi";

import { BrandIcon, BrandWordmark } from "./BrandLogo";

import type { ReactNode } from "react";

const VALUE_PROPS = [
  { icon: PiTimerDuotone, text: "集中した時間は、自動で記録" },
  { icon: PiSealCheckDuotone, text: "続けるのは、週末5分の振り返りだけ" },
];

type Props = {
  title: ReactNode;
  subtitle: ReactNode;
};

export const BrandPanel = ({ title, subtitle }: Props) => {
  return (
    <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden p-12 lg:flex">
      <div className="absolute inset-0 bg-gradient-to-br from-yellow-400 via-orange-400 to-orange-500" />
      <div className="absolute -top-20 -right-20 size-96 rounded-full bg-white/10" />
      <div className="absolute -bottom-32 -left-16 size-96 rounded-full bg-orange-400/20" />
      <div className="absolute top-1/2 right-1/4 size-48 rounded-full bg-white/5" />

      <div className="relative z-10 flex items-center gap-3">
        <BrandIcon size="lg" />
        <BrandWordmark size="lg" className="text-white drop-shadow-sm" />
      </div>

      <div className="relative z-10 space-y-8">
        <div className="space-y-5">
          <h1 className="text-5xl leading-tight font-bold tracking-tight text-white drop-shadow-sm xl:text-6xl">
            {title}
          </h1>
          <p className="text-lg leading-relaxed text-white/85 xl:text-xl">{subtitle}</p>
        </div>

        <ul className="space-y-3">
          {VALUE_PROPS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-base text-white/90">
              <Icon className="size-5 shrink-0 text-white" />
              {text}
            </li>
          ))}
        </ul>
      </div>

      <p className="relative z-10 text-xs text-white/40">© 2026 Growvie. All rights reserved.</p>
    </div>
  );
};
