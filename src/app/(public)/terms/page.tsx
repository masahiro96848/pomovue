import "@features/landing-page/styles/landing-page.css";

import { LandingFooter } from "@features/landing-page/components/client/ui/LandingFooter";
import { LandingHeader } from "@features/landing-page/components/client/ui/LandingHeader";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "利用規約 | Pomovue",
  description: "Pomovue の利用規約です。サービスの利用条件をご確認ください。",
};

export default function TermsPage() {
  return (
    <div className="lp-page">
      <LandingHeader />
      <main>
        <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
          <h1 className="text-foreground mb-8 text-2xl font-bold sm:text-[28px]">利用規約</h1>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第1条 はじめに</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>本規約は Pomovue（以下「本サービス」）の利用条件を定めるものです。</li>
            <li>本サービスを利用した時点で本規約に同意したものとみなします。</li>
            <li>本サービスは個人が運営する無料の Web サービスです。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第2条 定義</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>「本サービス」: Pomovue が提供するタイムトラッキング・振り返りサービス</li>
            <li>「ユーザー」: 本サービスに登録し利用する個人</li>
            <li>「コンテンツ」: ユーザーが本サービスに入力したタスク・記録・振り返りデータ等</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第3条 アカウント</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>Google アカウントを用いた認証で登録を行います。</li>
            <li>アカウントの管理責任はユーザーにあります。</li>
            <li>1人につき1アカウントとします。</li>
            <li>アカウント削除は設定画面からいつでも可能です。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第4条 サービス内容</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>ポモドーロタイマーによる集中時間の記録</li>
            <li>タスク管理（かんばんボード）</li>
            <li>週次振り返りレポート</li>
            <li>インサイト（集中パターンの可視化）</li>
          </ul>
          <p className="text-muted-foreground mt-2 mb-3 text-sm leading-relaxed">
            上記は予告なく変更・追加される場合があります。
          </p>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第5条 禁止事項</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>不正アクセス・サーバーへの過負荷行為</li>
            <li>自動化ツール（bot・スクレイピング等）による大量アクセス</li>
            <li>他のユーザーへのなりすまし</li>
            <li>本サービスの逆コンパイル・リバースエンジニアリング</li>
            <li>法令または公序良俗に反する行為</li>
            <li>本サービスの運営を妨害する行為</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第6条 知的財産権</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>本サービスに関する知的財産権は運営者に帰属します。</li>
            <li>ユーザーが入力したコンテンツの権利はユーザーに帰属します。</li>
            <li>運営者はサービス提供に必要な範囲でユーザーコンテンツを利用できます。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第7条 免責事項</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>本サービスは「現状有姿」で提供され、完全性・正確性・可用性を保証しません。</li>
            <li>データの損失・破損について、運営者は一切の責任を負いません。</li>
            <li>本サービスの利用により生じた損害について、運営者は一切の責任を負いません。</li>
            <li>天災・障害等の不可抗力による損害について、運営者は責任を負いません。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">
            第8条 サービスの変更・停止・終了
          </h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>運営者は事前の通知なくサービスの内容を変更できます。</li>
            <li>メンテナンス・障害等によりサービスを一時停止する場合があります。</li>
            <li>サービスを終了する場合は、可能な限り事前にユーザーへ通知します。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第9条 利用規約の変更</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>運営者は本規約をいつでも変更できます。</li>
            <li>変更後の規約は本ページに掲載した時点で効力を生じます。</li>
            <li>重要な変更がある場合は、サービス内で通知します。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">
            第10条 準拠法・管轄裁判所
          </h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>本規約は日本法に準拠します。</li>
            <li>紛争が生じた場合は、東京地方裁判所を第一審の専属的合意管轄裁判所とします。</li>
          </ul>

          <p className="text-muted-foreground mt-10 text-sm leading-relaxed">
            制定日: 2026年4月29日
          </p>
        </article>
      </main>
      <LandingFooter />
    </div>
  );
}
