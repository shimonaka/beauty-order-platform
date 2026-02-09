-- ========================================
-- Sample Data for Development
-- ========================================

-- Note: This requires existing auth.users entries
-- Run this after creating users through Supabase Auth

-- Sample Dealers
INSERT INTO dealers (id, user_id, company_name, contact_name, phone, email, prefecture, city)
VALUES 
  ('d1000000-0000-0000-0000-000000000001', 'REPLACE_WITH_DEALER_USER_ID_1', 
   '株式会社ビューティサプライ', '山田太郎', '03-1234-5678', 'yamada@beauty-supply.co.jp', '東京都', '渋谷区'),
  ('d1000000-0000-0000-0000-000000000002', 'REPLACE_WITH_DEALER_USER_ID_2',
   'ヘアプロダクツ株式会社', '佐藤花子', '06-1234-5678', 'sato@hair-products.co.jp', '大阪府', '大阪市'),
  ('d1000000-0000-0000-0000-000000000003', 'REPLACE_WITH_DEALER_USER_ID_3',
   'コスメティックジャパン', '鈴木一郎', '052-123-4567', 'suzuki@cosmetic-japan.co.jp', '愛知県', '名古屋市');

-- Sample Salons
INSERT INTO salons (id, user_id, name, phone, address, prefecture, city, staff_count, business_hours, holiday)
VALUES
  ('s1000000-0000-0000-0000-000000000001', 'REPLACE_WITH_SALON_USER_ID_1',
   'Hair Salon MIYABI', '03-9876-5432', '渋谷区神南1-1-1', '東京都', '渋谷区', 5, '10:00-20:00', '毎週火曜日'),
  ('s1000000-0000-0000-0000-000000000002', 'REPLACE_WITH_SALON_USER_ID_2',
   'Beauty Room SAKURA', '03-8765-4321', '新宿区新宿3-3-3', '東京都', '新宿区', 3, '10:00-19:00', '毎週月曜日'),
  ('s1000000-0000-0000-0000-000000000003', 'REPLACE_WITH_SALON_USER_ID_3',
   'Hair Design TAKUMI', '06-9876-5432', '大阪市中央区心斎橋1-1-1', '大阪府', '大阪市', 8, '09:00-21:00', '不定休'),
  ('s1000000-0000-0000-0000-000000000004', 'REPLACE_WITH_SALON_USER_ID_4',
   'Salon de HANA', '052-987-6543', '名古屋市中区栄1-1-1', '愛知県', '名古屋市', 4, '10:00-19:00', '毎週水曜日');

-- Sample Salon-Dealer Relationships
INSERT INTO salon_dealers (salon_id, dealer_id, status)
VALUES
  ('s1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 'active'),
  ('s1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000002', 'active'),
  ('s1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001', 'active'),
  ('s1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000002', 'active'),
  ('s1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000003', 'active'),
  ('s1000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000003', 'active');

-- Sample Products
INSERT INTO products (dealer_id, name, category, brand, sku, unit_price, unit)
VALUES
  -- ディーラー1の商品
  ('d1000000-0000-0000-0000-000000000001', 'カラー剤 ナチュラルブラウン', 'カラー剤', 'ColorPro', 'CP-NB-001', 1500, '本'),
  ('d1000000-0000-0000-0000-000000000001', 'カラー剤 アッシュブラウン', 'カラー剤', 'ColorPro', 'CP-AB-001', 1500, '本'),
  ('d1000000-0000-0000-0000-000000000001', 'シャンプー 500ml', 'シャンプー', 'HairCare', 'HC-SP-500', 2000, '本'),
  ('d1000000-0000-0000-0000-000000000001', 'トリートメント 500ml', 'トリートメント', 'HairCare', 'HC-TR-500', 2500, '本'),
  -- ディーラー2の商品
  ('d1000000-0000-0000-0000-000000000002', 'パーマ液 1剤', 'パーマ液', 'PermaPro', 'PP-1-001', 3000, 'セット'),
  ('d1000000-0000-0000-0000-000000000002', 'パーマ液 2剤', 'パーマ液', 'PermaPro', 'PP-2-001', 2500, 'セット'),
  ('d1000000-0000-0000-0000-000000000002', 'スタイリングジェル', 'スタイリング', 'StyleMax', 'SM-GEL-001', 1200, '個'),
  -- ディーラー3の商品
  ('d1000000-0000-0000-0000-000000000003', 'ヘアオイル 100ml', 'ヘアケア', 'OilCare', 'OC-100', 1800, '本'),
  ('d1000000-0000-0000-0000-000000000003', 'ヘアマスク 200g', 'ヘアケア', 'OilCare', 'OC-HM-200', 2200, '個');

-- Sample Orders (過去3ヶ月分)
INSERT INTO orders (salon_id, dealer_id, status, note, ordered_at, confirmed_at, shipped_at, delivered_at)
VALUES
  -- MIYABI の発注
  ('s1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', 
   'delivered', 'カラー剤いつものお願いします', 
   NOW() - INTERVAL '60 days', NOW() - INTERVAL '59 days', NOW() - INTERVAL '58 days', NOW() - INTERVAL '57 days'),
  ('s1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001',
   'delivered', NULL,
   NOW() - INTERVAL '45 days', NOW() - INTERVAL '44 days', NOW() - INTERVAL '43 days', NOW() - INTERVAL '42 days'),
  ('s1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001',
   'delivered', 'シャンプーも追加で',
   NOW() - INTERVAL '30 days', NOW() - INTERVAL '29 days', NOW() - INTERVAL '28 days', NOW() - INTERVAL '27 days'),
  ('s1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001',
   'shipped', NULL,
   NOW() - INTERVAL '15 days', NOW() - INTERVAL '14 days', NOW() - INTERVAL '13 days', NULL),
  ('s1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001',
   'pending', 'いつもの商品をお願いします',
   NOW() - INTERVAL '1 day', NULL, NULL, NULL),
  -- SAKURA の発注
  ('s1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001',
   'delivered', NULL,
   NOW() - INTERVAL '20 days', NOW() - INTERVAL '19 days', NOW() - INTERVAL '18 days', NOW() - INTERVAL '17 days'),
  ('s1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000001',
   'confirmed', '至急お願いします',
   NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day', NULL, NULL),
  -- TAKUMI の発注
  ('s1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000002',
   'delivered', NULL,
   NOW() - INTERVAL '25 days', NOW() - INTERVAL '24 days', NOW() - INTERVAL '23 days', NOW() - INTERVAL '22 days'),
  ('s1000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000003',
   'processing', 'ヘアオイル多めにお願いします',
   NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 days', NULL, NULL);

-- Sample Notification Settings (will be created on user signup)
-- These would be created via trigger when a user signs up
