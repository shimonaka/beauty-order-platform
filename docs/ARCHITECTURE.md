# アーキテクチャ設計書

## 1. システム全体構成

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              クライアント層                                   │
│  ┌────────────────────────┐     ┌────────────────────────┐                 │
│  │    美容室向けPWA        │     │   ディーラー向けPWA     │                 │
│  │  (React + TypeScript)  │     │  (React + TypeScript)  │                 │
│  │                        │     │                        │                 │
│  │  - 発注ボタン          │     │  - ダッシュボード       │                 │
│  │  - 発注履歴            │     │  - 発注一覧            │                 │
│  │  - 通知設定            │     │  - 分析画面            │                 │
│  └───────────┬────────────┘     └───────────┬────────────┘                 │
└──────────────┼──────────────────────────────┼──────────────────────────────┘
               │                              │
               ▼                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              API Gateway                                     │
│                         (Cloudflare Workers)                                │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │                        Hono Framework                                   │ │
│  │  /api/auth/*        - 認証関連                                          │ │
│  │  /api/orders/*      - 発注関連                                          │ │
│  │  /api/salons/*      - 美容室関連                                        │ │
│  │  /api/dealers/*     - ディーラー関連                                    │ │
│  │  /api/notifications/* - 通知関連                                        │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────┬──────────────────────────────────┘
                                           │
          ┌────────────────────────────────┼────────────────────────────────┐
          │                                │                                │
          ▼                                ▼                                ▼
┌──────────────────┐           ┌──────────────────┐           ┌──────────────────┐
│    Supabase      │           │   LINE Message   │           │    SendGrid      │
│   (PostgreSQL)   │           │       API        │           │     (Email)      │
│                  │           │                  │           │                  │
│  - users         │           │  - Push通知      │           │  - メール通知    │
│  - salons        │           │  - Webhook       │           │  - トランザク    │
│  - dealers       │           │                  │           │    ションメール  │
│  - orders        │           │                  │           │                  │
│  - order_items   │           │                  │           │                  │
└──────────────────┘           └──────────────────┘           └──────────────────┘
```

## 2. フロントエンドアーキテクチャ

### 2.1 技術スタック

| 要素 | 技術 | 理由 |
|------|------|------|
| フレームワーク | React 18 | エコシステムの充実、開発効率 |
| 言語 | TypeScript | 型安全性、開発体験 |
| ビルドツール | Vite | 高速な開発サーバー |
| スタイリング | Tailwind CSS | 生産性、カスタマイズ性 |
| UIコンポーネント | shadcn/ui | アクセシビリティ、カスタマイズ性 |
| 状態管理 | TanStack Query | サーバー状態管理の最適化 |
| フォーム | React Hook Form + Zod | バリデーション、パフォーマンス |
| ルーティング | React Router v6 | 標準的なルーティング |

### 2.2 ディレクトリ構造

```
src/
├── api/                    # APIクライアント・エンドポイント
│   ├── client.ts          # Supabaseクライアント
│   ├── orders.ts          # 発注API
│   ├── auth.ts            # 認証API
│   └── notifications.ts   # 通知API
├── components/            # 共通コンポーネント
│   ├── ui/               # shadcn/ui基本コンポーネント
│   ├── forms/            # フォームコンポーネント
│   └── layout/           # レイアウトコンポーネント
├── hooks/                # カスタムフック
│   ├── useAuth.ts        # 認証フック
│   ├── useOrders.ts      # 発注フック
│   └── useNotifications.ts # 通知フック
├── pages/                # ページコンポーネント
│   ├── salon/            # 美容室向け
│   │   ├── Home.tsx
│   │   ├── OrderHistory.tsx
│   │   └── Settings.tsx
│   └── dealer/           # ディーラー向け
│       ├── Dashboard.tsx
│       ├── OrderList.tsx
│       └── SalonDetail.tsx
├── types/                # 型定義
│   ├── index.ts
│   ├── order.ts
│   ├── salon.ts
│   └── dealer.ts
├── utils/                # ユーティリティ
│   ├── format.ts
│   └── validation.ts
├── styles/               # グローバルスタイル
│   └── globals.css
├── App.tsx
└── main.tsx
```

### 2.3 PWA対応

```typescript
// vite.config.ts での PWA 設定
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Beauty Order Platform',
        short_name: 'BeautyOrder',
        theme_color: '#d946ef',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});
```

## 3. バックエンドアーキテクチャ

### 3.1 技術スタック

| 要素 | 技術 | 理由 |
|------|------|------|
| ランタイム | Cloudflare Workers | エッジでの高速実行、グローバル展開 |
| フレームワーク | Hono | 軽量、高速、TypeScript対応 |
| データベース | Supabase (PostgreSQL) | リアルタイム、認証統合 |
| 認証 | Supabase Auth | JWT、ソーシャル認証対応 |
| 通知 | LINE Message API + SendGrid | 到達率、信頼性 |

### 3.2 APIエンドポイント設計

```
/api
├── /auth
│   ├── POST /signup          # 新規登録
│   ├── POST /login           # ログイン
│   ├── POST /logout          # ログアウト
│   └── GET  /me              # 現在のユーザー情報
│
├── /orders
│   ├── GET    /              # 発注一覧
│   ├── POST   /              # 新規発注
│   ├── GET    /:id           # 発注詳細
│   └── PATCH  /:id/status    # ステータス更新
│
├── /salons
│   ├── GET    /              # 美容室一覧（ディーラー用）
│   ├── GET    /:id           # 美容室詳細
│   ├── PATCH  /:id           # 美容室情報更新
│   └── GET    /:id/orders    # 美容室の発注履歴
│
├── /dealers
│   ├── GET    /              # ディーラー一覧（美容室用）
│   ├── GET    /:id           # ディーラー詳細
│   ├── PATCH  /:id           # ディーラー情報更新
│   └── GET    /:id/salons    # 担当美容室一覧
│
└── /notifications
    ├── POST   /send          # 通知送信
    └── GET    /settings      # 通知設定取得
    └── PATCH  /settings      # 通知設定更新
```

### 3.3 Honoルーティング例

```typescript
// src/api/index.ts
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { jwt } from 'hono/jwt';

const app = new Hono();

// ミドルウェア
app.use('*', cors());
app.use('/api/*', jwt({ secret: process.env.JWT_SECRET }));

// ルート
app.route('/api/auth', authRoutes);
app.route('/api/orders', orderRoutes);
app.route('/api/salons', salonRoutes);
app.route('/api/dealers', dealerRoutes);
app.route('/api/notifications', notificationRoutes);

export default app;
```

## 4. データベース設計

### 4.1 ER図

```
┌─────────────────┐         ┌─────────────────┐
│     users       │         │    salons       │
├─────────────────┤         ├─────────────────┤
│ id (PK)         │────┐    │ id (PK)         │
│ email           │    │    │ user_id (FK)    │───┐
│ role            │    │    │ name            │   │
│ created_at      │    │    │ phone           │   │
│ updated_at      │    │    │ address         │   │
└─────────────────┘    │    │ created_at      │   │
                       │    └─────────────────┘   │
                       │             ▲            │
                       │             │            │
                       │    ┌────────┴────────┐   │
                       │    │ salon_dealers   │   │
                       │    ├─────────────────┤   │
                       │    │ salon_id (FK)   │───┘
                       │    │ dealer_id (FK)  │───┐
                       │    │ created_at      │   │
                       │    └─────────────────┘   │
                       │             ▲            │
                       │             │            │
┌─────────────────┐    │    ┌────────┴────────┐   │
│    dealers      │    │    │    orders       │   │
├─────────────────┤    │    ├─────────────────┤   │
│ id (PK)         │────┼───▶│ id (PK)         │   │
│ user_id (FK)    │    │    │ salon_id (FK)   │◀──┘
│ company_name    │    │    │ dealer_id (FK)  │
│ contact_name    │    │    │ status          │
│ phone           │    │    │ note            │
│ email           │    │    │ created_at      │
│ created_at      │    │    │ completed_at    │
└─────────────────┘    │    └─────────────────┘
                       │
                       └────────────────────────────
```

### 4.2 テーブル定義

詳細は `docs/DATABASE_SCHEMA.md` を参照。

## 5. 通知システム

### 5.1 LINE Messaging API連携

```typescript
// 通知フロー
1. 美容室が発注ボタンを押す
2. APIで発注データを保存
3. ディーラーの通知設定を確認
4. LINE Messaging APIで通知を送信
   - Flex Message形式で見やすく表示
   - アクションボタンで即座に対応可能
```

### 5.2 メール通知

```typescript
// SendGrid連携
- トランザクションメール（発注確認）
- リマインドメール（発注タイミング通知）
- ダイジェストメール（日次/週次レポート）
```

## 6. セキュリティ設計

### 6.1 認証・認可

```
┌─────────────────────────────────────────────────────────────┐
│                      認証フロー                              │
│                                                             │
│  1. ユーザーがログイン画面でメール/パスワードを入力          │
│  2. Supabase Authが認証                                     │
│  3. JWTトークンを発行                                       │
│  4. クライアントがトークンをlocalStorageに保存              │
│  5. 以降のリクエストにトークンを付与                        │
│  6. APIでトークンを検証                                     │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 Row Level Security (RLS)

```sql
-- 美容室は自分のデータのみアクセス可能
CREATE POLICY "Salons can view own data" ON salons
  FOR SELECT USING (user_id = auth.uid());

-- ディーラーは担当美容室のデータのみアクセス可能
CREATE POLICY "Dealers can view assigned salons" ON salons
  FOR SELECT USING (
    id IN (
      SELECT salon_id FROM salon_dealers
      WHERE dealer_id = (
        SELECT id FROM dealers WHERE user_id = auth.uid()
      )
    )
  );
```

## 7. デプロイメント

### 7.1 環境構成

```
┌─────────────────────────────────────────────────────────────┐
│                      本番環境                                │
├─────────────────────────────────────────────────────────────┤
│  フロントエンド: Cloudflare Pages                           │
│  バックエンド:   Cloudflare Workers                         │
│  データベース:   Supabase (Production)                      │
│  CDN:           Cloudflare                                  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                     ステージング環境                         │
├─────────────────────────────────────────────────────────────┤
│  フロントエンド: Cloudflare Pages (Preview)                 │
│  バックエンド:   Cloudflare Workers (Staging)               │
│  データベース:   Supabase (Staging)                         │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                       開発環境                               │
├─────────────────────────────────────────────────────────────┤
│  フロントエンド: Vite Dev Server (localhost:3000)           │
│  バックエンド:   Wrangler Dev (localhost:8787)              │
│  データベース:   Supabase (Development)                     │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 CI/CD

```yaml
# GitHub Actions ワークフロー
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npm run build
      - run: npx wrangler deploy
```

## 8. 監視・ログ

### 8.1 監視項目

| 項目 | ツール | アラート条件 |
|------|--------|--------------|
| API応答時間 | Cloudflare Analytics | >1000ms |
| エラー率 | Sentry | >1% |
| データベース | Supabase Dashboard | 接続数>80% |
| 稼働率 | UptimeRobot | ダウン検知 |

### 8.2 ログ収集

```typescript
// 構造化ログの出力
logger.info('Order created', {
  orderId: order.id,
  salonId: salon.id,
  dealerId: dealer.id,
  timestamp: new Date().toISOString(),
});
```
