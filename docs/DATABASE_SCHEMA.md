# データベーススキーマ設計書

## 1. 概要

PostgreSQL（Supabase）を使用したリレーショナルデータベース設計。
Row Level Security (RLS) により、適切なアクセス制御を実現。

## 2. テーブル一覧

| テーブル名 | 説明 |
|-----------|------|
| users | ユーザー基本情報（Supabase Auth連携） |
| salons | 美容室情報 |
| dealers | ディーラー情報 |
| salon_dealers | 美容室-ディーラー関連付け |
| orders | 発注情報 |
| order_items | 発注明細（Phase 2以降） |
| products | 商品マスタ（Phase 2以降） |
| notifications | 通知履歴 |
| notification_settings | 通知設定 |

## 3. テーブル詳細

### 3.1 users（ユーザー）

Supabase Authの `auth.users` テーブルを拡張。

```sql
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('salon', 'dealer', 'admin')),
  display_name TEXT,
  avatar_url TEXT,
  line_user_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- インデックス
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_line_user_id ON users(line_user_id);

-- RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);
```

### 3.2 salons（美容室）

```sql
CREATE TABLE public.salons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  postal_code TEXT,
  prefecture TEXT,
  city TEXT,
  staff_count INTEGER,
  business_hours TEXT,
  holiday TEXT,
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- インデックス
CREATE INDEX idx_salons_user_id ON salons(user_id);
CREATE INDEX idx_salons_name ON salons(name);
CREATE INDEX idx_salons_prefecture ON salons(prefecture);

-- RLS
ALTER TABLE salons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can view own data" ON salons
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Salons can update own data" ON salons
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Dealers can view assigned salons" ON salons
  FOR SELECT USING (
    id IN (
      SELECT salon_id FROM salon_dealers sd
      JOIN dealers d ON sd.dealer_id = d.id
      WHERE d.user_id = auth.uid()
    )
  );
```

### 3.3 dealers（ディーラー）

```sql
CREATE TABLE public.dealers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  postal_code TEXT,
  prefecture TEXT,
  city TEXT,
  business_type TEXT,
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- インデックス
CREATE INDEX idx_dealers_user_id ON dealers(user_id);
CREATE INDEX idx_dealers_company_name ON dealers(company_name);

-- RLS
ALTER TABLE dealers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dealers can view own data" ON dealers
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Dealers can update own data" ON dealers
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Salons can view assigned dealers" ON dealers
  FOR SELECT USING (
    id IN (
      SELECT dealer_id FROM salon_dealers sd
      JOIN salons s ON sd.salon_id = s.id
      WHERE s.user_id = auth.uid()
    )
  );
```

### 3.4 salon_dealers（美容室-ディーラー関連）

```sql
CREATE TABLE public.salon_dealers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id UUID NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(salon_id, dealer_id)
);

-- インデックス
CREATE INDEX idx_salon_dealers_salon_id ON salon_dealers(salon_id);
CREATE INDEX idx_salon_dealers_dealer_id ON salon_dealers(dealer_id);

-- RLS
ALTER TABLE salon_dealers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can view own relationships" ON salon_dealers
  FOR SELECT USING (
    salon_id IN (SELECT id FROM salons WHERE user_id = auth.uid())
  );

CREATE POLICY "Dealers can view own relationships" ON salon_dealers
  FOR SELECT USING (
    dealer_id IN (SELECT id FROM dealers WHERE user_id = auth.uid())
  );
```

### 3.5 orders（発注）

```sql
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  salon_id UUID NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')
  ),
  note TEXT,
  total_amount DECIMAL(10, 2),
  ordered_at TIMESTAMPTZ DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 発注番号の自動生成
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.order_number := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
    LPAD(NEXTVAL('order_number_seq')::TEXT, 6, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE order_number_seq;

CREATE TRIGGER set_order_number
  BEFORE INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION generate_order_number();

-- インデックス
CREATE INDEX idx_orders_salon_id ON orders(salon_id);
CREATE INDEX idx_orders_dealer_id ON orders(dealer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_ordered_at ON orders(ordered_at DESC);

-- RLS
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can view own orders" ON orders
  FOR SELECT USING (
    salon_id IN (SELECT id FROM salons WHERE user_id = auth.uid())
  );

CREATE POLICY "Salons can create orders" ON orders
  FOR INSERT WITH CHECK (
    salon_id IN (SELECT id FROM salons WHERE user_id = auth.uid())
  );

CREATE POLICY "Dealers can view assigned orders" ON orders
  FOR SELECT USING (
    dealer_id IN (SELECT id FROM dealers WHERE user_id = auth.uid())
  );

CREATE POLICY "Dealers can update order status" ON orders
  FOR UPDATE USING (
    dealer_id IN (SELECT id FROM dealers WHERE user_id = auth.uid())
  );
```

### 3.6 order_items（発注明細）- Phase 2

```sql
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2),
  subtotal DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- インデックス
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- RLS（ordersと同様のポリシー）
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
```

### 3.7 products（商品マスタ）- Phase 2

```sql
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  brand TEXT,
  sku TEXT,
  description TEXT,
  unit_price DECIMAL(10, 2),
  unit TEXT DEFAULT '個',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- インデックス
CREATE INDEX idx_products_dealer_id ON products(dealer_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_name ON products(name);

-- RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dealers can manage own products" ON products
  FOR ALL USING (
    dealer_id IN (SELECT id FROM dealers WHERE user_id = auth.uid())
  );

CREATE POLICY "Salons can view dealer products" ON products
  FOR SELECT USING (
    dealer_id IN (
      SELECT dealer_id FROM salon_dealers sd
      JOIN salons s ON sd.salon_id = s.id
      WHERE s.user_id = auth.uid()
    )
  );
```

### 3.8 notifications（通知履歴）

```sql
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (
    type IN ('order_created', 'order_confirmed', 'order_shipped', 
             'order_reminder', 'system', 'promotion')
  ),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  channel TEXT NOT NULL CHECK (channel IN ('app', 'line', 'email')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'read')),
  sent_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- インデックス
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid());
```

### 3.9 notification_settings（通知設定）

```sql
CREATE TABLE public.notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  order_created BOOLEAN DEFAULT TRUE,
  order_confirmed BOOLEAN DEFAULT TRUE,
  order_shipped BOOLEAN DEFAULT TRUE,
  order_reminder BOOLEAN DEFAULT TRUE,
  promotion BOOLEAN DEFAULT FALSE,
  preferred_channel TEXT DEFAULT 'line' CHECK (
    preferred_channel IN ('app', 'line', 'email')
  ),
  reminder_days_before INTEGER DEFAULT 3,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own settings" ON notification_settings
  FOR ALL USING (user_id = auth.uid());
```

## 4. Phase 2 追加テーブル

### 4.1 order_patterns（発注パターン分析）

```sql
CREATE TABLE public.order_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id UUID NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
  avg_interval_days DECIMAL(5, 1),
  last_order_at TIMESTAMPTZ,
  next_predicted_at TIMESTAMPTZ,
  order_count INTEGER DEFAULT 0,
  confidence_score DECIMAL(3, 2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(salon_id, dealer_id)
);

-- インデックス
CREATE INDEX idx_order_patterns_salon_id ON order_patterns(salon_id);
CREATE INDEX idx_order_patterns_dealer_id ON order_patterns(dealer_id);
CREATE INDEX idx_order_patterns_next_predicted_at ON order_patterns(next_predicted_at);
```

### 4.2 inventory（在庫）- Phase 3

```sql
CREATE TABLE public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id UUID NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 0,
  min_quantity INTEGER DEFAULT 1,
  last_restocked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(salon_id, product_id)
);

-- RLS
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can manage own inventory" ON inventory
  FOR ALL USING (
    salon_id IN (SELECT id FROM salons WHERE user_id = auth.uid())
  );
```

## 5. トリガー関数

### 5.1 updated_at 自動更新

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 各テーブルにトリガーを設定
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_salons_updated_at
  BEFORE UPDATE ON salons
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ... 他のテーブルも同様
```

### 5.2 発注パターン更新

```sql
CREATE OR REPLACE FUNCTION update_order_pattern()
RETURNS TRIGGER AS $$
DECLARE
  pattern_record RECORD;
BEGIN
  -- 既存パターンを取得または作成
  INSERT INTO order_patterns (salon_id, dealer_id, last_order_at, order_count)
  VALUES (NEW.salon_id, NEW.dealer_id, NEW.ordered_at, 1)
  ON CONFLICT (salon_id, dealer_id)
  DO UPDATE SET
    last_order_at = NEW.ordered_at,
    order_count = order_patterns.order_count + 1,
    updated_at = NOW();
  
  -- 平均間隔を計算
  UPDATE order_patterns op
  SET 
    avg_interval_days = (
      SELECT AVG(EXTRACT(DAY FROM (o2.ordered_at - o1.ordered_at)))
      FROM orders o1
      JOIN orders o2 ON o1.salon_id = o2.salon_id 
        AND o1.dealer_id = o2.dealer_id
        AND o2.ordered_at > o1.ordered_at
      WHERE o1.salon_id = NEW.salon_id 
        AND o1.dealer_id = NEW.dealer_id
    ),
    next_predicted_at = NEW.ordered_at + (
      (SELECT AVG(EXTRACT(DAY FROM (o2.ordered_at - o1.ordered_at)))
       FROM orders o1
       JOIN orders o2 ON o1.salon_id = o2.salon_id 
         AND o1.dealer_id = o2.dealer_id
         AND o2.ordered_at > o1.ordered_at
       WHERE o1.salon_id = NEW.salon_id 
         AND o1.dealer_id = NEW.dealer_id) || ' days'
    )::INTERVAL
  WHERE op.salon_id = NEW.salon_id AND op.dealer_id = NEW.dealer_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_order_pattern_trigger
  AFTER INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION update_order_pattern();
```

## 6. ビュー

### 6.1 発注サマリー

```sql
CREATE VIEW order_summary AS
SELECT 
  o.id,
  o.order_number,
  o.status,
  o.ordered_at,
  s.name AS salon_name,
  d.company_name AS dealer_name,
  COALESCE(
    (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id),
    0
  ) AS item_count,
  o.total_amount
FROM orders o
JOIN salons s ON o.salon_id = s.id
JOIN dealers d ON o.dealer_id = d.id;
```

### 6.2 ディーラーダッシュボード

```sql
CREATE VIEW dealer_dashboard AS
SELECT 
  d.id AS dealer_id,
  d.company_name,
  COUNT(DISTINCT sd.salon_id) AS salon_count,
  COUNT(DISTINCT o.id) FILTER (
    WHERE o.ordered_at >= NOW() - INTERVAL '30 days'
  ) AS orders_30d,
  COUNT(DISTINCT o.id) FILTER (
    WHERE o.status = 'pending'
  ) AS pending_orders
FROM dealers d
LEFT JOIN salon_dealers sd ON d.id = sd.dealer_id
LEFT JOIN orders o ON d.id = o.dealer_id
GROUP BY d.id, d.company_name;
```

## 7. マイグレーションファイル

`database/migrations/` に以下の順序でマイグレーションファイルを配置：

```
001_create_users.sql
002_create_salons.sql
003_create_dealers.sql
004_create_salon_dealers.sql
005_create_orders.sql
006_create_order_items.sql
007_create_products.sql
008_create_notifications.sql
009_create_notification_settings.sql
010_create_order_patterns.sql
011_create_inventory.sql
012_create_triggers.sql
013_create_views.sql
014_create_rls_policies.sql
```
