-- ========================================
-- Beauty Order Platform - Initial Schema
-- ========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- 1. Users Table
-- ========================================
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

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_line_user_id ON users(line_user_id);

-- ========================================
-- 2. Salons Table
-- ========================================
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

CREATE INDEX idx_salons_user_id ON salons(user_id);
CREATE INDEX idx_salons_name ON salons(name);
CREATE INDEX idx_salons_prefecture ON salons(prefecture);

-- ========================================
-- 3. Dealers Table
-- ========================================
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

CREATE INDEX idx_dealers_user_id ON dealers(user_id);
CREATE INDEX idx_dealers_company_name ON dealers(company_name);

-- ========================================
-- 4. Salon-Dealer Relationships
-- ========================================
CREATE TABLE public.salon_dealers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id UUID NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(salon_id, dealer_id)
);

CREATE INDEX idx_salon_dealers_salon_id ON salon_dealers(salon_id);
CREATE INDEX idx_salon_dealers_dealer_id ON salon_dealers(dealer_id);

-- ========================================
-- 5. Orders Table
-- ========================================
CREATE SEQUENCE IF NOT EXISTS order_number_seq;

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

CREATE INDEX idx_orders_salon_id ON orders(salon_id);
CREATE INDEX idx_orders_dealer_id ON orders(dealer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_ordered_at ON orders(ordered_at DESC);

-- ========================================
-- 6. Products Table (Phase 2)
-- ========================================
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

CREATE INDEX idx_products_dealer_id ON products(dealer_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_name ON products(name);

-- ========================================
-- 7. Order Items Table (Phase 2)
-- ========================================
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

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- ========================================
-- 8. Order Patterns Table (Phase 2)
-- ========================================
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

CREATE INDEX idx_order_patterns_salon_id ON order_patterns(salon_id);
CREATE INDEX idx_order_patterns_dealer_id ON order_patterns(dealer_id);
CREATE INDEX idx_order_patterns_next_predicted_at ON order_patterns(next_predicted_at);

-- ========================================
-- 9. Inventory Table (Phase 3)
-- ========================================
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

CREATE INDEX idx_inventory_salon_id ON inventory(salon_id);
CREATE INDEX idx_inventory_product_id ON inventory(product_id);

-- ========================================
-- 10. Notifications Table
-- ========================================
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

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- ========================================
-- 11. Notification Settings Table
-- ========================================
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

-- ========================================
-- Trigger Functions
-- ========================================

-- Auto-update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Generate order number
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
  NEW.order_number := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
    LPAD(NEXTVAL('order_number_seq')::TEXT, 6, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update order pattern on new order
CREATE OR REPLACE FUNCTION update_order_pattern()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert or update order pattern
  INSERT INTO order_patterns (salon_id, dealer_id, last_order_at, order_count)
  VALUES (NEW.salon_id, NEW.dealer_id, NEW.ordered_at, 1)
  ON CONFLICT (salon_id, dealer_id)
  DO UPDATE SET
    last_order_at = NEW.ordered_at,
    order_count = order_patterns.order_count + 1,
    updated_at = NOW();
  
  -- Calculate average interval (simplified)
  WITH intervals AS (
    SELECT 
      EXTRACT(DAY FROM (lead(ordered_at) OVER (ORDER BY ordered_at) - ordered_at)) AS interval_days
    FROM orders
    WHERE salon_id = NEW.salon_id AND dealer_id = NEW.dealer_id
  )
  UPDATE order_patterns
  SET 
    avg_interval_days = (SELECT AVG(interval_days) FROM intervals WHERE interval_days IS NOT NULL),
    next_predicted_at = NEW.ordered_at + 
      ((SELECT AVG(interval_days) FROM intervals WHERE interval_days IS NOT NULL) || ' days')::INTERVAL
  WHERE salon_id = NEW.salon_id AND dealer_id = NEW.dealer_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- Triggers
-- ========================================

-- updated_at triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_salons_updated_at BEFORE UPDATE ON salons
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dealers_updated_at BEFORE UPDATE ON dealers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_salon_dealers_updated_at BEFORE UPDATE ON salon_dealers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_order_patterns_updated_at BEFORE UPDATE ON order_patterns
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_settings_updated_at BEFORE UPDATE ON notification_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Order number generation trigger
CREATE TRIGGER set_order_number BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION generate_order_number();

-- Order pattern update trigger
CREATE TRIGGER update_order_pattern_trigger AFTER INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION update_order_pattern();
