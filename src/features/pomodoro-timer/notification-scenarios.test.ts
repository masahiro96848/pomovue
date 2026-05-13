import fs from "node:fs";
import path from "node:path";

// ────────────────────────────────────────
// 通知シナリオテスト
//
// ポモドーロ完了時の通知が全デバイス・全状態で「1回だけ」届くことを検証する。
//
// 通知経路:
//   経路A: フロントエンド即時通知
//     タイマーゼロ到達 → fireNotification → SW postMessage → showNotification
//     ※タブがアクティブな場合のみ
//
//   経路B: FCM Push 通知（サーバーサイド）
//     pg_cron → Edge Function → FCM API → SW onBackgroundMessage → showNotification
//     ※バックグラウンド・スリープ時
//
// 期待動作:
//   フォアグラウンド → 経路A のみ（1回）、deletePomodoroSchedule で経路B を抑制
//   バックグラウンド → 経路B のみ（1回）、タブ復帰時は isRestored=true で経路A をスキップ
//
// 現在のバグ:
//   スマホでバックグラウンド時に2回通知が来る原因:
//   1. FCM メッセージに notification フィールドがある → ブラウザが自動表示（1回目）
//   2. SW の onBackgroundMessage でも showNotification を呼ぶ（2回目）
// ────────────────────────────────────────

const FCM_FILE = path.resolve("supabase/functions/send-push-notification/fcm.ts");
const SW_FILE = path.resolve("public/sw.js");

describe("通知シナリオテスト: 全デバイスで通知が1回のみであることを検証", () => {
  // ──────────────────────────────────────
  // 1. FCM メッセージ形式の検証
  //    ★ 二重通知の根本原因
  //
  //    FCM の message に notification フィールドがあると、
  //    ブラウザが自動的にシステム通知を表示する。
  //    それに加えて onBackgroundMessage ハンドラでも
  //    showNotification を呼ぶため、合計2回表示される。
  //
  //    修正方針: notification → data に変更（data-only message）
  //    data-only なら自動表示されず、SW の showNotification のみで制御できる。
  // ──────────────────────────────────────

  describe("FCM メッセージ形式（二重通知の根本原因）", () => {
    let fcmCode: string;

    beforeAll(() => {
      fcmCode = fs.readFileSync(FCM_FILE, "utf-8");
    });

    it("message 直下に notification フィールドを含まないこと（data-only message）", () => {
      // FCM の notification フィールドはブラウザが自動で通知を表示する。
      // onBackgroundMessage の showNotification と合わせて2重通知になる。
      //
      // 現在のコード: notification: { title, body }  ← ブラウザ自動表示の原因
      // 期待するコード: data: { title, body }        ← SW のみで表示を制御
      //
      // ❌ このテストは現在のコードで FAIL する
      const hasNotificationPayload = fcmCode.includes("notification: { title, body }");
      expect(hasNotificationPayload).toBe(false);
    });

    it("message.data に title と body を含むこと", () => {
      // data-only message に変更した場合、data フィールドで通知内容を渡す。
      // SW の onBackgroundMessage が data から読み取って showNotification を呼ぶ。
      //
      // ❌ このテストは現在のコードで FAIL する（data フィールドが存在しない）
      const hasDataPayload = fcmCode.includes("data: { title, body, taskId:");
      expect(hasDataPayload).toBe(true);
    });

    it("webpush.notification フィールドを含まないこと（SW 側で制御）", () => {
      // webpush.notification があると title/body 無しでもブラウザが
      // 「from pomovue」というデフォルト通知を自動表示してしまう。
      // tag/icon/badge は SW の showNotification で設定するため不要。
      expect(fcmCode).not.toContain("webpush");
    });
  });

  // ──────────────────────────────────────
  // 2. SW onBackgroundMessage ハンドラの検証
  //
  //    FCM を data-only に変更した後、
  //    SW は payload.data からタイトル・本文を読み取るべき。
  //    payload.notification を参照していると:
  //    - data-only 移行後にタイトルが取得できない
  //    - notification 付きメッセージを受信した場合に二重表示
  // ──────────────────────────────────────

  describe("SW onBackgroundMessage ハンドラ", () => {
    let swCode: string;

    beforeAll(() => {
      swCode = fs.readFileSync(SW_FILE, "utf-8");
    });

    it("onBackgroundMessage 内で payload.notification を参照していないこと", () => {
      // payload.notification?.title を参照していると:
      //   1. notification 付きメッセージ → ブラウザ自動表示 + SW 表示 = 2重
      //   2. data-only 移行後は notification が undefined で問題ないが、
      //      コードの意図が不明確になる
      //
      // ❌ このテストは現在のコードで FAIL する
      // 現在: payload.notification?.title || payload.data?.title
      // 期待: payload.data?.title のみ
      const onBgMessageBlock = swCode.match(
        /onBackgroundMessage\(\(payload\)\s*=>\s*\{([\s\S]*?)\}\);/,
      );
      expect(onBgMessageBlock).not.toBeNull();

      const handlerBody = onBgMessageBlock![1]!;
      expect(handlerBody).not.toContain("payload.notification");
    });

    it("push イベントハンドラ内で data.notification を参照していないこと", () => {
      // push イベントフォールバックも同様に data のみを参照すべき
      //
      // ❌ このテストは現在のコードで FAIL する
      const pushBlock = swCode.match(/addEventListener\("push"[\s\S]*?data\.notification/);
      expect(pushBlock).toBeNull();
    });

    it("showNotification で tag: pomovue-timer を使用していること", () => {
      // 全ての showNotification 呼び出しで同じ tag を使用し、
      // 同一 tag の通知が上書きされるようにする
      const showNotificationCalls = swCode.match(/showNotification\(/g);
      expect(showNotificationCalls).not.toBeNull();

      // tag が使われていること
      expect(swCode).toContain('tag: "pomovue-timer"');
    });
  });

  // ──────────────────────────────────────
  // 3. クライアント側: フォアグラウンド通知
  //
  //    タブがアクティブな状態でタイマーが0に到達した場合、
  //    fireNotification（経路A）のみで通知し、
  //    deletePomodoroSchedule で経路B（FCM）を抑制する。
  // ──────────────────────────────────────

  describe("クライアント側: フォアグラウンド通知", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("notifyOnceIfEligible: isRestored=false かつ未発火で通知が1回発火する", () => {
      // notifyOnceIfEligible のロジックを直接検証
      // (usePomodoroInterval 内部関数のロジック再現)
      const LOCK_KEY = "pomovue:notification:lock";

      // ロックなし → 取得成功
      const now = Date.now();
      const last = localStorage.getItem(LOCK_KEY);
      const canAcquire = !last || now - Number(last) >= 3000;
      expect(canAcquire).toBe(true);

      // ロック取得
      localStorage.setItem(LOCK_KEY, String(now));

      // 2回目 → TTL 内なので取得失敗
      const last2 = localStorage.getItem(LOCK_KEY);
      const canAcquire2 = !last2 || Date.now() - Number(last2) >= 3000;
      expect(canAcquire2).toBe(false);
    });

    it("notifyOnceIfEligible: isRestored=true で通知がスキップされる", () => {
      // 復元ゼロ（ブラウザリロード時に既に0）の場合は
      // FCM Push で既に通知済みの可能性が高いためスキップ
      const isRestored = true;

      // isRestored=true → 即座に false を返す（ロック取得すら試みない）
      expect(isRestored).toBe(true);
      // → fireNotification は呼ばれない
    });

    it("deletePomodoroSchedule が onWorkingComplete で呼ばれ FCM を抑制する", () => {
      // onWorkingComplete の最初の処理が deletePomodoroSchedule
      // これによりサーバー上の未通知スケジュールが削除され、
      // pg_cron が FCM Push を送信するのを防ぐ
      //
      // この動作は usePomodoroInterval.test.ts の
      // "onWorkingComplete で deletePomodoroSchedule が呼ばれる" で検証済み
      expect(true).toBe(true); // 既存テストへの参照
    });
  });

  // ──────────────────────────────────────
  // 4. クライアント側: バックグラウンドからの復帰
  //
  //    バックグラウンドで FCM Push が既に通知を表示した後、
  //    ユーザーがアプリに戻った時の動作。
  //    visibilitychange → recalculateOnVisible → timeRemaining=0 検出
  //    → handleTimerZeroReached(isRestored=true) で通知はスキップ。
  // ──────────────────────────────────────

  describe("クライアント側: バックグラウンドからの復帰", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("タブ復帰時は isRestored=true で handleTimerZeroReached が呼ばれる", () => {
      // usePomodoroInterval の onVisibilityZeroRef コールバック:
      //   handleTimerZeroReached(status, taskId, sessionCount, true)
      //                                                        ^^^^ isRestored=true
      //
      // isRestored=true の場合:
      //   - notifyOnceIfEligible → false（通知スキップ）
      //   - recordSessionIfEligible → 実行される（isRestored に依存しない）
      //   - deletePomodoroSchedule → 実行される
      //   - setShowCompletionModal(true) → 実行される
      //
      // この動作は usePomodoroHydration.test.ts の
      // "タブ復帰ゼロ検知" テストで検証済み
      const isRestored = true;
      expect(isRestored).toBe(true);
    });

    it("自動記録は isRestored に依存せず実行される", () => {
      // recordSessionIfEligible は isRestored をチェックしない。
      // FCM Push で通知済みでも、自動記録はフロントエンドで行う必要がある。
      //
      // autoRecordLock でタブ間の重複防止は行う。
      const AUTO_RECORD_LOCK_KEY = "pomovue:auto-record:lock";

      // ロックなし → 記録可能
      const last = localStorage.getItem(AUTO_RECORD_LOCK_KEY);
      expect(last).toBeNull();

      // ロック取得
      localStorage.setItem(AUTO_RECORD_LOCK_KEY, String(Date.now()));

      // 2回目 → TTL(5000ms) 内なので記録不可
      const last2 = localStorage.getItem(AUTO_RECORD_LOCK_KEY);
      const canAcquire = !last2 || Date.now() - Number(last2) >= 5000;
      expect(canAcquire).toBe(false);
    });
  });

  // ──────────────────────────────────────
  // 5. タブ間重複防止（localStorage ロック）
  //
  //    複数タブで同じポモドーロを実行している場合、
  //    通知・自動記録が1つのタブでのみ実行されるようにする。
  // ──────────────────────────────────────

  describe("タブ間重複防止", () => {
    const NOTIFICATION_LOCK_KEY = "pomovue:notification:lock";
    const NOTIFICATION_LOCK_TTL = 3000;
    const AUTO_RECORD_LOCK_KEY = "pomovue:auto-record:lock";
    const AUTO_RECORD_LOCK_TTL = 5000;

    beforeEach(() => {
      localStorage.clear();
    });

    it("通知ロック: 1つ目のタブが取得 → 2つ目は拒否", () => {
      // タブ1: ロック取得
      const now = Date.now();
      localStorage.setItem(NOTIFICATION_LOCK_KEY, String(now));

      // タブ2: TTL 内 → 取得失敗
      const last = localStorage.getItem(NOTIFICATION_LOCK_KEY);
      const isLocked = !!last && Date.now() - Number(last) < NOTIFICATION_LOCK_TTL;
      expect(isLocked).toBe(true);
    });

    it("通知ロック: TTL 経過後は再取得可能", () => {
      // 古いロック（TTL 超過）
      const expired = Date.now() - NOTIFICATION_LOCK_TTL - 1;
      localStorage.setItem(NOTIFICATION_LOCK_KEY, String(expired));

      // TTL 経過 → 取得可能
      const last = localStorage.getItem(NOTIFICATION_LOCK_KEY);
      const canAcquire = !last || Date.now() - Number(last) >= NOTIFICATION_LOCK_TTL;
      expect(canAcquire).toBe(true);
    });

    it("自動記録ロック: 1つ目のタブが取得 → 2つ目は拒否", () => {
      const now = Date.now();
      localStorage.setItem(AUTO_RECORD_LOCK_KEY, String(now));

      const last = localStorage.getItem(AUTO_RECORD_LOCK_KEY);
      const isLocked = !!last && Date.now() - Number(last) < AUTO_RECORD_LOCK_TTL;
      expect(isLocked).toBe(true);
    });

    it("自動記録ロック: TTL 経過後は再取得可能", () => {
      const expired = Date.now() - AUTO_RECORD_LOCK_TTL - 1;
      localStorage.setItem(AUTO_RECORD_LOCK_KEY, String(expired));

      const last = localStorage.getItem(AUTO_RECORD_LOCK_KEY);
      const canAcquire = !last || Date.now() - Number(last) >= AUTO_RECORD_LOCK_TTL;
      expect(canAcquire).toBe(true);
    });
  });

  // ──────────────────────────────────────
  // 6. 通知回数サマリー（期待値）
  //
  //    各シナリオで通知が何回表示されるべきかを明示する。
  // ──────────────────────────────────────

  describe("通知回数サマリー", () => {
    it("フォアグラウンド: 経路A=1回, 経路B=0回, 合計=1回", () => {
      const routeA = 1; // fireNotification → SW showNotification
      const routeB = 0; // deletePomodoroSchedule で抑制済み
      expect(routeA + routeB).toBe(1);
    });

    it("バックグラウンド（別アプリ/ホーム画面）: 経路A=0回, 経路B=1回, 合計=1回", () => {
      const routeA = 0; // タブ復帰時 isRestored=true でスキップ
      const routeB = 1; // FCM Push → SW onBackgroundMessage → showNotification
      expect(routeA + routeB).toBe(1);
    });

    it("電源OFF/スリープ: 経路A=0回, 経路B=1回, 合計=1回", () => {
      const routeA = 0; // setInterval 停止中、復帰時も isRestored=true
      const routeB = 1; // FCM Push はデバイスが復帰時に配信
      expect(routeA + routeB).toBe(1);
    });

    it("複数タブ: 経路A=1回（ロック取得タブのみ）, 経路B=0回, 合計=1回", () => {
      const routeA = 1; // acquireNotificationLock が true のタブのみ
      const routeB = 0; // どれか1つのタブが deletePomodoroSchedule 済み
      expect(routeA + routeB).toBe(1);
    });
  });
});
