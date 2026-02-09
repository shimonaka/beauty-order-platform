-- ========================================
-- Row Level Security Policies
-- ========================================

-- ========================================
-- Users Table RLS
-- ========================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- ========================================
-- Salons Table RLS
-- ========================================
ALTER TABLE salons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can view own data" ON salons
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Salons can insert own data" ON salons
  FOR INSERT WITH CHECK (user_id = auth.uid());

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

-- ========================================
-- Dealers Table RLS
-- ========================================
ALTER TABLE dealers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dealers can view own data" ON dealers
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Dealers can insert own data" ON dealers
  FOR INSERT WITH CHECK (user_id = auth.uid());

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

-- ========================================
-- Salon Dealers Table RLS
-- ========================================
ALTER TABLE salon_dealers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can view own relationships" ON salon_dealers
  FOR SELECT USING (
    salon_id IN (SELECT id FROM salons WHERE user_id = auth.uid())
  );

CREATE POLICY "Salons can create relationships" ON salon_dealers
  FOR INSERT WITH CHECK (
    salon_id IN (SELECT id FROM salons WHERE user_id = auth.uid())
  );

CREATE POLICY "Dealers can view own relationships" ON salon_dealers
  FOR SELECT USING (
    dealer_id IN (SELECT id FROM dealers WHERE user_id = auth.uid())
  );

CREATE POLICY "Dealers can accept relationships" ON salon_dealers
  FOR UPDATE USING (
    dealer_id IN (SELECT id FROM dealers WHERE user_id = auth.uid())
  );

-- ========================================
-- Orders Table RLS
-- ========================================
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

-- ========================================
-- Products Table RLS
-- ========================================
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

-- ========================================
-- Order Items Table RLS
-- ========================================
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can view own order items" ON order_items
  FOR SELECT USING (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN salons s ON o.salon_id = s.id
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Salons can create order items" ON order_items
  FOR INSERT WITH CHECK (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN salons s ON o.salon_id = s.id
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Dealers can view assigned order items" ON order_items
  FOR SELECT USING (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN dealers d ON o.dealer_id = d.id
      WHERE d.user_id = auth.uid()
    )
  );

-- ========================================
-- Order Patterns Table RLS
-- ========================================
ALTER TABLE order_patterns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can view own patterns" ON order_patterns
  FOR SELECT USING (
    salon_id IN (SELECT id FROM salons WHERE user_id = auth.uid())
  );

CREATE POLICY "Dealers can view assigned patterns" ON order_patterns
  FOR SELECT USING (
    dealer_id IN (SELECT id FROM dealers WHERE user_id = auth.uid())
  );

-- ========================================
-- Inventory Table RLS
-- ========================================
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salons can manage own inventory" ON inventory
  FOR ALL USING (
    salon_id IN (SELECT id FROM salons WHERE user_id = auth.uid())
  );

CREATE POLICY "Dealers can view assigned salon inventory" ON inventory
  FOR SELECT USING (
    salon_id IN (
      SELECT salon_id FROM salon_dealers sd
      JOIN dealers d ON sd.dealer_id = d.id
      WHERE d.user_id = auth.uid()
    )
  );

-- ========================================
-- Notifications Table RLS
-- ========================================
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid());

-- ========================================
-- Notification Settings Table RLS
-- ========================================
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own settings" ON notification_settings
  FOR ALL USING (user_id = auth.uid());
