import "@features/landing-page/styles/landing-page.css";

import { LandingFooter } from "@features/landing-page/components/client/ui/LandingFooter";
import { LandingHeader } from "@features/landing-page/components/client/ui/LandingHeader";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "プライバシーポリシー | Pomovue",
  description: "Pomovue のプライバシーポリシーです。個人情報の取り扱いについてご確認ください。",
};

export default function PrivacyPage() {
  return (
    <div className="lp-page">
      <LandingHeader />
      <main>
        <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
          <h1 className="text-foreground mb-8 text-2xl font-bold sm:text-[28px]">
            プライバシーポリシー
          </h1>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第1条 はじめに</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>Pomovue（以下「本サービス」）における個人情報の取り扱いについて定めます。</li>
            <li>本サービスは個人情報保護法を遵守します。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第2条 収集する情報</h2>

          <h3 className="text-foreground mt-4 mb-2 text-base font-semibold">
            2-1. アカウント情報（Google OAuth 経由）
          </h3>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>メールアドレス</li>
            <li>表示名</li>
          </ul>
          <p className="text-muted-foreground mt-2 mb-3 text-sm leading-relaxed">
            ※ Google のパスワードは取得しません。
          </p>

          <h3 className="text-foreground mt-4 mb-2 text-base font-semibold">
            2-2. ユーザーが入力する情報
          </h3>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>タスクのタイトル・説明</li>
            <li>ゴール・マイルストーンの名称</li>
            <li>ポモドーロの記録（開始時刻・終了時刻・集中レベル）</li>
            <li>週次振り返りのメモ</li>
          </ul>

          <h3 className="text-foreground mt-4 mb-2 text-base font-semibold">
            2-3. 自動的に収集する情報
          </h3>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>アクセスログ（IP アドレス、ブラウザ情報、アクセス日時）</li>
            <li>Google Analytics によるページビュー・行動データ（Cookie 使用）</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第3条 情報の利用目的</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>サービスの提供・運営・改善</li>
            <li>ユーザー認証・アカウント管理</li>
            <li>利用状況の分析（Google Analytics）</li>
            <li>サービスに関するお知らせの送信</li>
            <li>不正利用の防止</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">
            第4条 Cookie・アクセス解析
          </h2>

          <h3 className="text-foreground mt-4 mb-2 text-base font-semibold">
            4-1. Google Analytics
          </h3>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>本サービスでは Google Analytics 4（GA4）を使用しています。</li>
            <li>GA4 は Cookie を使用してユーザーの行動データを収集します。</li>
            <li>収集されるデータ: ページビュー、セッション時間、参照元、デバイス情報等</li>
            <li>データは匿名化されており、個人を特定するものではありません。</li>
            <li>
              Google のデータ利用については{" "}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground underline"
              >
                Google のプライバシーポリシー
              </a>{" "}
              を参照してください。
            </li>
          </ul>

          <h3 className="text-foreground mt-4 mb-2 text-base font-semibold">
            4-2. Cookie のオプトアウト
          </h3>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>ブラウザの設定で Cookie を無効化できます。</li>
            <li>
              <a
                href="https://tools.google.com/dlpage/gaoptout"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground underline"
              >
                Google Analytics オプトアウトアドオン
              </a>{" "}
              を使用できます。
            </li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第5条 第三者提供</h2>
          <p className="text-muted-foreground mb-3 text-sm leading-relaxed">
            原則として、個人情報を第三者に提供しません。以下の場合を除きます:
          </p>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>法令に基づく場合</li>
            <li>ユーザーの同意がある場合</li>
            <li>人の生命・身体・財産の保護に必要な場合</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第6条 データの保管</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>ユーザーデータは Supabase（AWS 東京リージョン: ap-northeast-1）に保管されます。</li>
            <li>通信は SSL/TLS により暗号化されます。</li>
            <li>データベースへのアクセスは認証されたリクエストのみに制限されます。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第7条 データの保持期間</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>アカウントが有効な間、データを保持します。</li>
            <li>アカウント削除時、関連する全てのデータを削除します。</li>
            <li>削除後のデータ復旧はできません。</li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第8条 ユーザーの権利</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>
              <strong>アクセス権</strong>: 自分のデータを確認できます（サービス画面から閲覧可能）。
            </li>
            <li>
              <strong>訂正権</strong>: 自分のデータを編集できます（サービス画面から編集可能）。
            </li>
            <li>
              <strong>削除権</strong>:
              アカウント削除により全データを削除できます（設定画面から実行可能）。
            </li>
            <li>
              <strong>データポータビリティ</strong>:
              将来的にデータエクスポート機能の提供を検討しています。
            </li>
          </ul>

          <h2 className="text-foreground mt-10 mb-3 text-lg font-bold">第9条 ポリシーの変更</h2>
          <ul className="text-muted-foreground list-disc space-y-1 pl-6 text-sm">
            <li>本ポリシーは予告なく変更される場合があります。</li>
            <li>重要な変更がある場合は、サービス内で通知します。</li>
            <li>最新版は常に本ページに掲載されます。</li>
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
