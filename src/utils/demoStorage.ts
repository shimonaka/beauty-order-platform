// デモモード用のLocalStorageベースのデータ管理
// トピー商事専用MVP v3

// ========================================
// 型定義
// ========================================

export interface Staff {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface Salon {
  id: string;
  name: string;
  url_token: string;
  staff_id: string;
  memo: string | null;
  correction_factor: number;
  predicted_next_date: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  salon_id: string;
  note: string | null;
  status: 'pending' | 'confirmed';
  expected_days: number | null; // 7, 14, 21, 30, 45, null
  images: string[]; // Base64画像の配列
  created_at: string;
  confirmed_at: string | null;
}

// リレーション付き
export interface OrderWithDetails extends Order {
  salon: Salon;
  staff: Staff;
}

export interface SalonWithStaff extends Salon {
  staff: Staff;
  last_order_date: string | null;
  days_since_last_order: number | null;
}

// ========================================
// ストレージキー
// ========================================

const STORAGE_KEYS = {
  STAFFS: 'topy_staffs',
  SALONS: 'topy_salons',
  ORDERS: 'topy_orders',
  CURRENT_STAFF: 'topy_current_staff',
};

// ========================================
// 初期データ
// ========================================

const initialStaffs: Staff[] = [
  { id: 'staff-001', name: '山田', email: 'yamada@topy.co.jp', created_at: '2026-01-01T00:00:00.000Z' },
  { id: 'staff-002', name: '鈴木', email: 'suzuki@topy.co.jp', created_at: '2026-01-01T00:00:00.000Z' },
  { id: 'staff-003', name: '佐藤', email: 'sato@topy.co.jp', created_at: '2026-01-01T00:00:00.000Z' },
];

// 予測日を計算（デモ用）
function getInitialPredictedDate(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString().split('T')[0];
}

const initialSalons: Salon[] = [
  {
    id: 'salon-001',
    name: 'Hair Salon MIYABI',
    url_token: 'miyabi-a1b2c3',
    staff_id: 'staff-001',
    memo: '・金曜午前着希望\n・オーナーの田中さんが発注担当\n・イルミナはオーシャン8が定番',
    correction_factor: 1.0,
    predicted_next_date: getInitialPredictedDate(2), // 2日後
    created_at: '2026-01-15T00:00:00.000Z',
  },
  {
    id: 'salon-002',
    name: 'Beauty Room 花',
    url_token: 'hana-d4e5f6',
    staff_id: 'staff-002',
    memo: '・月末は多めに頼む傾向あり',
    correction_factor: 1.0,
    predicted_next_date: getInitialPredictedDate(5), // 5日後
    created_at: '2026-01-20T00:00:00.000Z',
  },
  {
    id: 'salon-003',
    name: 'カットハウス青山',
    url_token: 'aoyama-g7h8i9',
    staff_id: 'staff-001',
    memo: null,
    correction_factor: 1.0,
    predicted_next_date: getInitialPredictedDate(3), // 3日後
    created_at: '2026-01-25T00:00:00.000Z',
  },
];

// デモ用の過去発注データ
function getInitialOrders(): Order[] {
  const now = new Date();
  return [
    {
      id: 'order-demo-001',
      salon_id: 'salon-001',
      note: 'イルミナ オーシャン 8 × 3本\nオキシ 6% 2L × 1本',
      status: 'confirmed',
      expected_days: 14,
      images: [],
      created_at: new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000).toISOString(), // 12日前
      confirmed_at: new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
    },
    {
      id: 'order-demo-002',
      salon_id: 'salon-001',
      note: 'いつものお願いします',
      status: 'confirmed',
      expected_days: 14,
      images: [],
      created_at: new Date(now.getTime() - 26 * 24 * 60 * 60 * 1000).toISOString(), // 26日前
      confirmed_at: new Date(now.getTime() - 26 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
    },
    {
      id: 'order-demo-003',
      salon_id: 'salon-003',
      note: 'シャンプー1ケース',
      status: 'confirmed',
      expected_days: 21,
      images: [],
      created_at: new Date(now.getTime() - 18 * 24 * 60 * 60 * 1000).toISOString(), // 18日前
      confirmed_at: new Date(now.getTime() - 18 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
    },
  ];
}

// ========================================
// 初期化
// ========================================

export function initDemoData() {
  if (!localStorage.getItem(STORAGE_KEYS.STAFFS)) {
    localStorage.setItem(STORAGE_KEYS.STAFFS, JSON.stringify(initialStaffs));
  }
  if (!localStorage.getItem(STORAGE_KEYS.SALONS)) {
    localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(initialSalons));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ORDERS)) {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(getInitialOrders()));
  }
}

// ========================================
// 担当者ログイン
// ========================================

export function loginAsStaff(staffId: string): Staff | null {
  const staff = getStaff(staffId);
  if (!staff) return null;
  localStorage.setItem(STORAGE_KEYS.CURRENT_STAFF, staffId);
  return staff;
}

export function logoutStaff() {
  localStorage.removeItem(STORAGE_KEYS.CURRENT_STAFF);
}

export function getCurrentStaff(): Staff | null {
  const staffId = localStorage.getItem(STORAGE_KEYS.CURRENT_STAFF);
  if (!staffId) return null;
  return getStaff(staffId);
}

// ========================================
// 担当者
// ========================================

export function getStaffs(): Staff[] {
  initDemoData();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.STAFFS) || '[]');
}

export function getStaff(id: string): Staff | undefined {
  return getStaffs().find(s => s.id === id);
}

// ========================================
// 店舗
// ========================================

export function getSalons(): Salon[] {
  initDemoData();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.SALONS) || '[]');
}

export function getMySalonsWithDetails(): SalonWithStaff[] {
  const currentStaff = getCurrentStaff();
  if (!currentStaff) return [];
  
  const salons = getSalons().filter(s => s.staff_id === currentStaff.id);
  const orders = getOrders();
  
  return salons.map(salon => {
    // 最後の発注を取得
    const salonOrders = orders
      .filter(o => o.salon_id === salon.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    
    const lastOrder = salonOrders[0];
    const lastOrderDate = lastOrder?.created_at || null;
    const daysSinceLastOrder = lastOrderDate 
      ? Math.floor((Date.now() - new Date(lastOrderDate).getTime()) / (1000 * 60 * 60 * 24))
      : null;
    
    return {
      ...salon,
      staff: currentStaff,
      last_order_date: lastOrderDate,
      days_since_last_order: daysSinceLastOrder,
    };
  });
}

export function getSalonByToken(token: string): SalonWithStaff | undefined {
  const salons = getSalons();
  const salon = salons.find(s => s.url_token === token);
  if (!salon) return undefined;
  
  const staff = getStaff(salon.staff_id);
  if (!staff) return undefined;
  
  const orders = getOrders();
  const salonOrders = orders
    .filter(o => o.salon_id === salon.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  
  const lastOrder = salonOrders[0];
  const lastOrderDate = lastOrder?.created_at || null;
  const daysSinceLastOrder = lastOrderDate 
    ? Math.floor((Date.now() - new Date(lastOrderDate).getTime()) / (1000 * 60 * 60 * 24))
    : null;
  
  return { ...salon, staff, last_order_date: lastOrderDate, days_since_last_order: daysSinceLastOrder };
}

export function getSalonById(id: string): SalonWithStaff | undefined {
  const salons = getSalons();
  const salon = salons.find(s => s.id === id);
  if (!salon) return undefined;
  
  const staff = getStaff(salon.staff_id);
  if (!staff) return undefined;
  
  const orders = getOrders();
  const salonOrders = orders
    .filter(o => o.salon_id === salon.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  
  const lastOrder = salonOrders[0];
  const lastOrderDate = lastOrder?.created_at || null;
  const daysSinceLastOrder = lastOrderDate 
    ? Math.floor((Date.now() - new Date(lastOrderDate).getTime()) / (1000 * 60 * 60 * 24))
    : null;
  
  return { ...salon, staff, last_order_date: lastOrderDate, days_since_last_order: daysSinceLastOrder };
}

function generateUrlToken(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'salon';
  const random = Math.random().toString(36).substring(2, 8);
  return `${base}-${random}`;
}

export function createSalon(name: string): SalonWithStaff | null {
  const currentStaff = getCurrentStaff();
  if (!currentStaff) return null;
  
  initDemoData();
  const salons = getSalons();
  
  const newSalon: Salon = {
    id: `salon-${Date.now()}`,
    name,
    url_token: generateUrlToken(name),
    staff_id: currentStaff.id,
    memo: null,
    correction_factor: 1.0,
    predicted_next_date: null,
    created_at: new Date().toISOString(),
  };
  
  salons.push(newSalon);
  localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(salons));
  
  return { ...newSalon, staff: currentStaff, last_order_date: null, days_since_last_order: null };
}

export function updateSalonMemo(salonId: string, memo: string): boolean {
  const salons = getSalons();
  const index = salons.findIndex(s => s.id === salonId);
  if (index === -1) return false;
  
  salons[index].memo = memo;
  localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(salons));
  return true;
}

export function updateSalonName(salonId: string, name: string): boolean {
  const salons = getSalons();
  const index = salons.findIndex(s => s.id === salonId);
  if (index === -1) return false;
  
  salons[index].name = name;
  localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(salons));
  return true;
}

export function regenerateUrlToken(salonId: string): string | null {
  const salons = getSalons();
  const index = salons.findIndex(s => s.id === salonId);
  if (index === -1) return null;
  
  const newToken = generateUrlToken(salons[index].name);
  salons[index].url_token = newToken;
  localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(salons));
  return newToken;
}

// ========================================
// 予測計算
// ========================================

function calculatePredictedDate(salonId: string, expectedDays: number | null): string | null {
  if (!expectedDays) return null;
  
  const salons = getSalons();
  const salon = salons.find(s => s.id === salonId);
  if (!salon) return null;
  
  const correctionFactor = salon.correction_factor || 1.0;
  const predictedDays = Math.round(expectedDays * correctionFactor);
  
  const date = new Date();
  date.setDate(date.getDate() + predictedDays);
  return date.toISOString().split('T')[0];
}

function updateCorrectionFactor(salonId: string, expectedDays: number): void {
  const salons = getSalons();
  const orders = getOrders();
  const index = salons.findIndex(s => s.id === salonId);
  if (index === -1) return;
  
  // 直近の発注を取得
  const salonOrders = orders
    .filter(o => o.salon_id === salonId && o.expected_days)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  
  if (salonOrders.length < 2) return; // 2回以上の発注が必要
  
  // 実際の発注間隔を計算
  const actualIntervals: number[] = [];
  for (let i = 0; i < Math.min(salonOrders.length - 1, 3); i++) {
    const current = new Date(salonOrders[i].created_at);
    const previous = new Date(salonOrders[i + 1].created_at);
    const interval = Math.floor((current.getTime() - previous.getTime()) / (1000 * 60 * 60 * 24));
    const expected = salonOrders[i + 1].expected_days || 14;
    actualIntervals.push(interval / expected);
  }
  
  if (actualIntervals.length > 0) {
    const avgFactor = actualIntervals.reduce((a, b) => a + b, 0) / actualIntervals.length;
    salons[index].correction_factor = Math.max(0.5, Math.min(2.0, avgFactor)); // 0.5〜2.0の範囲
    localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(salons));
  }
}

// ========================================
// 発注
// ========================================

export function getOrders(): Order[] {
  initDemoData();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
}

export function getMyOrdersWithDetails(filters?: {
  status?: 'pending' | 'confirmed';
}): OrderWithDetails[] {
  const currentStaff = getCurrentStaff();
  if (!currentStaff) return [];
  
  const orders = getOrders();
  const salons = getSalons();
  
  const mySalonIds = salons.filter(s => s.staff_id === currentStaff.id).map(s => s.id);
  
  let filtered = orders.filter(o => mySalonIds.includes(o.salon_id));
  
  if (filters?.status) {
    filtered = filtered.filter(o => o.status === filters.status);
  }
  
  filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  
  return filtered.map(order => {
    const salon = salons.find(s => s.id === order.salon_id)!;
    return { ...order, salon, staff: currentStaff };
  });
}

export function getOrdersBySalon(salonId: string): Order[] {
  const orders = getOrders();
  return orders
    .filter(o => o.salon_id === salonId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function createOrder(salonId: string, note?: string, images?: string[]): Order {
  initDemoData();
  const orders = getOrders();
  
  const newOrder: Order = {
    id: `order-${Date.now()}`,
    salon_id: salonId,
    note: note || null,
    status: 'pending',
    expected_days: null,
    images: images || [],
    created_at: new Date().toISOString(),
    confirmed_at: null,
  };
  
  orders.unshift(newOrder);
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  
  return newOrder;
}

export function setOrderExpectedDays(orderId: string, expectedDays: number | null): void {
  const orders = getOrders();
  const index = orders.findIndex(o => o.id === orderId);
  if (index === -1) return;
  
  orders[index].expected_days = expectedDays;
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  
  // 予測日を更新
  const salonId = orders[index].salon_id;
  const salons = getSalons();
  const salonIndex = salons.findIndex(s => s.id === salonId);
  if (salonIndex !== -1 && expectedDays) {
    salons[salonIndex].predicted_next_date = calculatePredictedDate(salonId, expectedDays);
    localStorage.setItem(STORAGE_KEYS.SALONS, JSON.stringify(salons));
    
    // 補正係数を更新
    updateCorrectionFactor(salonId, expectedDays);
  }
}

export function confirmOrder(orderId: string): Order | null {
  initDemoData();
  const orders = getOrders();
  const index = orders.findIndex(o => o.id === orderId);
  
  if (index === -1) return null;
  
  orders[index].status = 'confirmed';
  orders[index].confirmed_at = new Date().toISOString();
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  
  return orders[index];
}

// ========================================
// 予測リスト
// ========================================

export function getUpcomingPredictions(): SalonWithStaff[] {
  const salons = getMySalonsWithDetails();
  const today = new Date();
  const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  return salons
    .filter(salon => {
      if (!salon.predicted_next_date) return false;
      const predictedDate = new Date(salon.predicted_next_date);
      return predictedDate <= weekFromNow;
    })
    .sort((a, b) => {
      const dateA = new Date(a.predicted_next_date!);
      const dateB = new Date(b.predicted_next_date!);
      return dateA.getTime() - dateB.getTime();
    });
}

// ========================================
// 統計
// ========================================

export function getMyStats() {
  const currentStaff = getCurrentStaff();
  if (!currentStaff) return { totalSalons: 0, pendingOrders: 0, upcomingPredictions: 0 };
  
  const salons = getSalons().filter(s => s.staff_id === currentStaff.id);
  const salonIds = salons.map(s => s.id);
  const orders = getOrders().filter(o => salonIds.includes(o.salon_id));
  const upcoming = getUpcomingPredictions();
  
  return {
    totalSalons: salons.length,
    pendingOrders: orders.filter(o => o.status === 'pending').length,
    upcomingPredictions: upcoming.length,
  };
}

// ========================================
// リセット
// ========================================

export function resetDemoData() {
  localStorage.removeItem(STORAGE_KEYS.STAFFS);
  localStorage.removeItem(STORAGE_KEYS.SALONS);
  localStorage.removeItem(STORAGE_KEYS.ORDERS);
  localStorage.removeItem(STORAGE_KEYS.CURRENT_STAFF);
  initDemoData();
}
