// ========================================
// 共通型定義
// ========================================

export type UserRole = 'salon' | 'dealer' | 'admin';

export type OrderStatus = 
  | 'pending' 
  | 'confirmed' 
  | 'processing' 
  | 'shipped' 
  | 'delivered' 
  | 'cancelled';

export type NotificationType = 
  | 'order_created' 
  | 'order_confirmed' 
  | 'order_shipped' 
  | 'order_reminder' 
  | 'system' 
  | 'promotion';

export type NotificationChannel = 'app' | 'line' | 'email';

// ========================================
// ユーザー関連
// ========================================

export interface User {
  id: string;
  email: string;
  role: UserRole;
  display_name: string | null;
  avatar_url: string | null;
  line_user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: string;
  user: User;
}

// ========================================
// 美容室関連
// ========================================

export interface Salon {
  id: string;
  user_id: string;
  name: string;
  phone: string | null;
  address: string | null;
  postal_code: string | null;
  prefecture: string | null;
  city: string | null;
  staff_count: number | null;
  business_hours: string | null;
  holiday: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SalonWithUser extends Salon {
  user: User;
}

// ========================================
// ディーラー関連
// ========================================

export interface Dealer {
  id: string;
  user_id: string;
  company_name: string;
  contact_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  postal_code: string | null;
  prefecture: string | null;
  city: string | null;
  business_type: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DealerWithUser extends Dealer {
  user: User;
}

// ========================================
// 美容室-ディーラー関連
// ========================================

export interface SalonDealer {
  id: string;
  salon_id: string;
  dealer_id: string;
  status: 'active' | 'inactive' | 'pending';
  created_at: string;
  updated_at: string;
}

export interface SalonDealerWithDetails extends SalonDealer {
  salon: Salon;
  dealer: Dealer;
}

// ========================================
// 発注関連
// ========================================

export interface Order {
  id: string;
  order_number: string;
  salon_id: string;
  dealer_id: string;
  status: OrderStatus;
  note: string | null;
  total_amount: number | null;
  ordered_at: string;
  confirmed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderWithDetails extends Order {
  salon: Salon;
  dealer: Dealer;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number | null;
  subtotal: number | null;
  notes: string | null;
  created_at: string;
}

// ========================================
// 商品関連（Phase 2）
// ========================================

export interface Product {
  id: string;
  dealer_id: string;
  name: string;
  category: string | null;
  brand: string | null;
  sku: string | null;
  description: string | null;
  unit_price: number | null;
  unit: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ========================================
// 発注パターン関連（Phase 2）
// ========================================

export interface OrderPattern {
  id: string;
  salon_id: string;
  dealer_id: string;
  avg_interval_days: number | null;
  last_order_at: string | null;
  next_predicted_at: string | null;
  order_count: number;
  confidence_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface OrderPatternWithHistory extends OrderPattern {
  order_history: Array<{
    ordered_at: string;
    interval_days: number | null;
  }>;
}

// ========================================
// 在庫関連（Phase 3）
// ========================================

export interface Inventory {
  id: string;
  salon_id: string;
  product_id: string;
  quantity: number;
  min_quantity: number;
  last_restocked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InventoryWithProduct extends Inventory {
  product: Product;
}

// ========================================
// 通知関連
// ========================================

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  related_order_id: string | null;
  channel: NotificationChannel;
  status: 'pending' | 'sent' | 'failed' | 'read';
  sent_at: string | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationSettings {
  id: string;
  user_id: string;
  order_created: boolean;
  order_confirmed: boolean;
  order_shipped: boolean;
  order_reminder: boolean;
  promotion: boolean;
  preferred_channel: NotificationChannel;
  reminder_days_before: number;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  created_at: string;
  updated_at: string;
}

// ========================================
// APIレスポンス型
// ========================================

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{
      field: string;
      message: string;
    }>;
  };
}

// ========================================
// フォーム入力型
// ========================================

export interface SignupInput {
  email: string;
  password: string;
  role: UserRole;
  display_name?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CreateOrderInput {
  dealer_id: string;
  note?: string;
  items?: Array<{
    product_id?: string;
    product_name?: string;
    quantity: number;
    notes?: string;
  }>;
}

export interface UpdateSalonInput {
  name?: string;
  phone?: string;
  address?: string;
  postal_code?: string;
  prefecture?: string;
  city?: string;
  staff_count?: number;
  business_hours?: string;
  holiday?: string;
  notes?: string;
}

export interface UpdateDealerInput {
  company_name?: string;
  contact_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  postal_code?: string;
  prefecture?: string;
  city?: string;
  business_type?: string;
  notes?: string;
}

export interface UpdateNotificationSettingsInput {
  order_created?: boolean;
  order_confirmed?: boolean;
  order_shipped?: boolean;
  order_reminder?: boolean;
  promotion?: boolean;
  preferred_channel?: NotificationChannel;
  reminder_days_before?: number;
  quiet_hours_start?: string;
  quiet_hours_end?: string;
}

// ========================================
// ダッシュボード型
// ========================================

export interface DealerDashboard {
  salon_count: number;
  orders_today: number;
  orders_this_week: number;
  orders_this_month: number;
  pending_orders: number;
  upcoming_orders: Array<{
    salon_id: string;
    salon_name: string;
    predicted_at: string;
    confidence_score: number;
  }>;
}

export interface SalonDashboard {
  dealer_count: number;
  orders_this_month: number;
  last_order_at: string | null;
  recent_orders: Order[];
}
