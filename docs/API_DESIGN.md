# API設計書

## 1. 概要

RESTful APIをHonoフレームワークで実装。
認証にはSupabase Auth（JWT）を使用。

## 2. 共通仕様

### 2.1 ベースURL

```
開発環境: http://localhost:8787/api
本番環境: https://api.beauty-order.example.com/api
```

### 2.2 認証

```http
Authorization: Bearer <jwt_token>
```

### 2.3 レスポンス形式

**成功時**
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

**エラー時**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "入力値が不正です",
    "details": [
      { "field": "email", "message": "有効なメールアドレスを入力してください" }
    ]
  }
}
```

### 2.4 ステータスコード

| コード | 説明 |
|--------|------|
| 200 | 成功 |
| 201 | 作成成功 |
| 400 | リクエスト不正 |
| 401 | 認証エラー |
| 403 | 権限エラー |
| 404 | リソース不存在 |
| 422 | バリデーションエラー |
| 500 | サーバーエラー |

## 3. 認証API

### 3.1 新規登録

```http
POST /api/auth/signup
Content-Type: application/json

{
  "email": "salon@example.com",
  "password": "securePassword123",
  "role": "salon",
  "display_name": "美容室サンプル"
}
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "salon@example.com",
      "role": "salon",
      "display_name": "美容室サンプル"
    },
    "session": {
      "access_token": "eyJ...",
      "refresh_token": "xxx",
      "expires_at": "2024-02-01T00:00:00Z"
    }
  }
}
```

### 3.2 ログイン

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "salon@example.com",
  "password": "securePassword123"
}
```

### 3.3 ログアウト

```http
POST /api/auth/logout
Authorization: Bearer <token>
```

### 3.4 現在のユーザー取得

```http
GET /api/auth/me
Authorization: Bearer <token>
```

### 3.5 LINE認証

```http
POST /api/auth/line
Content-Type: application/json

{
  "code": "authorization_code_from_line",
  "redirect_uri": "https://app.example.com/callback"
}
```

## 4. 発注API

### 4.1 発注一覧取得

```http
GET /api/orders?page=1&limit=20&status=pending
Authorization: Bearer <token>
```

**クエリパラメータ**
| パラメータ | 型 | 説明 |
|-----------|-----|------|
| page | number | ページ番号（デフォルト: 1） |
| limit | number | 取得件数（デフォルト: 20、最大: 100） |
| status | string | ステータスフィルター |
| from | string | 開始日（ISO8601） |
| to | string | 終了日（ISO8601） |
| salon_id | uuid | 美容室ID（ディーラー向け） |

**レスポンス**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "order_number": "ORD-20240125-000001",
      "salon": {
        "id": "uuid",
        "name": "美容室サンプル"
      },
      "dealer": {
        "id": "uuid",
        "company_name": "ディーラーA"
      },
      "status": "pending",
      "note": "カラー剤を追加でお願いします",
      "ordered_at": "2024-01-25T10:30:00Z",
      "created_at": "2024-01-25T10:30:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 45
  }
}
```

### 4.2 発注作成（Phase 1: シンプル版）

```http
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "dealer_id": "uuid",
  "note": "いつもの商品をお願いします"
}
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "order_number": "ORD-20240125-000002",
    "status": "pending",
    "dealer": {
      "id": "uuid",
      "company_name": "ディーラーA",
      "contact_name": "山田太郎"
    },
    "note": "いつもの商品をお願いします",
    "ordered_at": "2024-01-25T10:35:00Z"
  }
}
```

### 4.3 発注作成（Phase 2: 明細付き）

```http
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "dealer_id": "uuid",
  "items": [
    {
      "product_id": "uuid",
      "quantity": 2
    },
    {
      "product_name": "カラー剤（茶）",
      "quantity": 5,
      "notes": "前回と同じもの"
    }
  ],
  "note": "来週火曜日希望"
}
```

### 4.4 発注詳細取得

```http
GET /api/orders/:id
Authorization: Bearer <token>
```

### 4.5 発注ステータス更新（ディーラー向け）

```http
PATCH /api/orders/:id/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "confirmed"
}
```

**有効なステータス遷移**
```
pending → confirmed → processing → shipped → delivered
pending → cancelled
confirmed → cancelled
```

## 5. 美容室API

### 5.1 美容室情報取得

```http
GET /api/salons/:id
Authorization: Bearer <token>
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "美容室サンプル",
    "phone": "03-1234-5678",
    "address": "東京都渋谷区...",
    "prefecture": "東京都",
    "city": "渋谷区",
    "staff_count": 5,
    "business_hours": "10:00-20:00",
    "holiday": "毎週火曜日",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

### 5.2 美容室情報更新

```http
PATCH /api/salons/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "美容室サンプル（更新）",
  "phone": "03-1234-5679"
}
```

### 5.3 美容室一覧取得（ディーラー向け）

```http
GET /api/salons?page=1&limit=20
Authorization: Bearer <token>
```

### 5.4 美容室の発注履歴

```http
GET /api/salons/:id/orders?page=1&limit=20
Authorization: Bearer <token>
```

### 5.5 美容室の発注傾向（Phase 2）

```http
GET /api/salons/:id/order-pattern
Authorization: Bearer <token>
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "salon_id": "uuid",
    "dealer_id": "uuid",
    "avg_interval_days": 14.5,
    "last_order_at": "2024-01-15T10:00:00Z",
    "next_predicted_at": "2024-01-29T10:00:00Z",
    "order_count": 12,
    "confidence_score": 0.85,
    "order_history": [
      { "ordered_at": "2024-01-15T10:00:00Z", "interval_days": 15 },
      { "ordered_at": "2024-01-01T10:00:00Z", "interval_days": 14 }
    ]
  }
}
```

## 6. ディーラーAPI

### 6.1 ディーラー情報取得

```http
GET /api/dealers/:id
Authorization: Bearer <token>
```

### 6.2 ディーラー情報更新

```http
PATCH /api/dealers/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "company_name": "ディーラーA株式会社",
  "contact_name": "山田太郎"
}
```

### 6.3 ディーラー一覧取得（美容室向け）

```http
GET /api/dealers
Authorization: Bearer <token>
```

### 6.4 担当美容室一覧

```http
GET /api/dealers/:id/salons?page=1&limit=20
Authorization: Bearer <token>
```

### 6.5 ダッシュボード情報

```http
GET /api/dealers/:id/dashboard
Authorization: Bearer <token>
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "salon_count": 25,
    "orders_today": 3,
    "orders_this_week": 12,
    "orders_this_month": 45,
    "pending_orders": 5,
    "upcoming_orders": [
      {
        "salon_id": "uuid",
        "salon_name": "美容室A",
        "predicted_at": "2024-01-28T00:00:00Z",
        "confidence_score": 0.9
      }
    ]
  }
}
```

## 7. 通知API

### 7.1 通知送信（内部API）

```http
POST /api/notifications/send
Authorization: Bearer <service_token>
Content-Type: application/json

{
  "user_id": "uuid",
  "type": "order_created",
  "title": "新しい発注がありました",
  "message": "美容室サンプルから発注依頼が届きました",
  "related_order_id": "uuid",
  "channels": ["line", "email"]
}
```

### 7.2 通知設定取得

```http
GET /api/notifications/settings
Authorization: Bearer <token>
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "order_created": true,
    "order_confirmed": true,
    "order_shipped": true,
    "order_reminder": true,
    "promotion": false,
    "preferred_channel": "line",
    "reminder_days_before": 3,
    "quiet_hours_start": "22:00",
    "quiet_hours_end": "08:00"
  }
}
```

### 7.3 通知設定更新

```http
PATCH /api/notifications/settings
Authorization: Bearer <token>
Content-Type: application/json

{
  "order_reminder": true,
  "reminder_days_before": 5,
  "preferred_channel": "email"
}
```

### 7.4 通知履歴取得

```http
GET /api/notifications?page=1&limit=20
Authorization: Bearer <token>
```

### 7.5 通知既読

```http
PATCH /api/notifications/:id/read
Authorization: Bearer <token>
```

## 8. 商品API（Phase 2）

### 8.1 商品一覧

```http
GET /api/products?dealer_id=uuid&category=カラー剤
Authorization: Bearer <token>
```

### 8.2 商品作成（ディーラー向け）

```http
POST /api/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "カラー剤A",
  "category": "カラー剤",
  "brand": "ブランドX",
  "sku": "CLR-A-001",
  "description": "ナチュラルブラウン",
  "unit_price": 1500,
  "unit": "本"
}
```

## 9. LINE連携API

### 9.1 LINE Webhookエンドポイント

```http
POST /api/line/webhook
X-Line-Signature: <signature>
Content-Type: application/json

{
  "events": [
    {
      "type": "message",
      "replyToken": "xxx",
      "source": { "userId": "Uxxxx", "type": "user" },
      "message": { "type": "text", "text": "発注" }
    }
  ]
}
```

### 9.2 LINE連携状態確認

```http
GET /api/line/status
Authorization: Bearer <token>
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "connected": true,
    "line_user_id": "Uxxxxx",
    "connected_at": "2024-01-20T10:00:00Z"
  }
}
```

### 9.3 LINE連携解除

```http
DELETE /api/line/connection
Authorization: Bearer <token>
```

## 10. エラーコード一覧

| コード | 説明 |
|--------|------|
| AUTH_REQUIRED | 認証が必要です |
| AUTH_INVALID_TOKEN | トークンが無効です |
| AUTH_EXPIRED_TOKEN | トークンの有効期限が切れています |
| PERMISSION_DENIED | 権限がありません |
| VALIDATION_ERROR | 入力値が不正です |
| RESOURCE_NOT_FOUND | リソースが見つかりません |
| ORDER_ALREADY_PROCESSED | 発注は既に処理済みです |
| INVALID_STATUS_TRANSITION | 無効なステータス遷移です |
| RATE_LIMIT_EXCEEDED | リクエスト制限を超えました |
| INTERNAL_ERROR | サーバーエラーが発生しました |

## 11. Rate Limiting

| エンドポイント | 制限 |
|---------------|------|
| POST /api/auth/* | 10回/分 |
| POST /api/orders | 30回/分 |
| GET /api/* | 100回/分 |
| POST /api/notifications/send | 100回/分（サービス） |
