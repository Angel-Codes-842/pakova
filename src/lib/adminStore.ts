import {
  CARWASH_EXTRAS,
  BARBER_STAFF,
  STORE_PRODUCTS,
} from '@/data/mockData';
import {
  BarberService,
  BarberStaff,
  BookingAppointment,
  CarwashExtra,
  CarwashService,
  Product,
  VehicleType,
} from '@/types';
import {
  CarwashAppointmentRecord,
  BarberAppointmentRecord,
  ShopOrderRecord,
} from '@/lib/supabase';

// =============================================================================
// KEYS DE LOCALSTORAGE
// =============================================================================
const KEYS = {
  PRODUCTS: 'pakova_store_products_v2',
  CARWASH_SERVICES: 'pakova_carwash_services_v2',
  CARWASH_EXTRAS: 'pakova_carwash_extras_v1',
  CARWASH_APPOINTMENTS: 'pakova_carwash_appointments_v2',
  BARBER_SERVICES: 'pakova_barber_services_v2',
  BARBER_STAFF: 'pakova_barber_staff_v2',
  BARBER_APPOINTMENTS: 'pakova_barber_appointments_v2',
  SHOP_ORDERS: 'pakova_shop_orders_v2',
  SETTINGS: 'pakova_business_settings_v2',
};

export interface BusinessSettings {
  businessName: string;
  whatsappNumber: string;
  carwashWhatsappNumber: string;
  address: string;
  openingHours: string;
  instagramCarwash: string;
  instagramBarber: string;
  instagramShop: string;
  aboutHeaderTitle: string;
  aboutHeaderSubtitle: string;
  aboutIntroTitle: string;
  aboutIntroBody: string;
  aboutCarwashTitle: string;
  aboutCarwashDescription: string;
  aboutShopTitle: string;
  aboutShopDescription: string;
  aboutBarberTitle: string;
  aboutBarberDescription: string;
  aboutHighlights: string[];
  carwashEnabled: boolean;
  shopEnabled: boolean;
  barberEnabled: boolean;
  carwashDisabledMessage: string;
  shopDisabledMessage: string;
  barberDisabledMessage: string;
}

export const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'Pakova',
  whatsappNumber: '595972995266',
  carwashWhatsappNumber: '595973342111',
  address: 'Pilar, Ñeembucú, Paraguay (Ref: Conce Coiffure)',
  openingHours: 'Lunes a Sábados de 08:00 a 20:00 hs',
  instagramCarwash: 'https://www.tiktok.com/@pakova.car.wash',
  instagramBarber: 'https://www.instagram.com/pakova_barber/',
  instagramShop: 'https://www.instagram.com/telephone_.shop/',
  aboutHeaderTitle: 'Sobre el Concepto Pakova',
  aboutHeaderSubtitle: 'Tres experiencias de primer nivel en un solo lugar',
  aboutIntroTitle: 'Una experiencia integral para tu estilo y tu tiempo',
  aboutIntroBody:
    'Pakova nace con una premisa simple pero revolucionaria: optimizar el tiempo de una misma persona en un solo lugar premium. Ya no necesitás coordinar días separados para lavar el auto, cortarte el pelo y buscar ese perfume importado o prenda que querías.',
  aboutCarwashTitle: 'Pakova Car Wash',
  aboutCarwashDescription:
    'Tratamientos de detailing, cerámicos y lavado integral con insumos importados.',
  aboutShopTitle: 'Telephone Shop',
  aboutShopDescription:
    'Perfumes de autor 100% originales, streetwear, gorras y accesorios exclusivos.',
  aboutBarberTitle: 'Pakova Barber',
  aboutBarberDescription:
    'Sillones de cuero premium y rituales de afeitado con toallas calientes.',
  aboutHighlights: [
    'Sistema de turnos unificado: agendá tu corte mientras lavan tu coche.',
    'PWA instalable para gestionar todo desde la pantalla de inicio de tu celular.',
  ],
  carwashEnabled: true,
  shopEnabled: true,
  barberEnabled: true,
  carwashDisabledMessage:
    'Estamos preparando la sección de Pakova Car Wash. Muy pronto vas a poder reservar tu lavado online.',
  shopDisabledMessage:
    'Estamos cargando el catálogo y preparando Telephone Shop. ¡Volvé pronto para descubrir todas las novedades!',
  barberDisabledMessage:
    'Esta sección se encuentra en proceso. Muy pronto habilitaremos la reserva de turnos online para Pakova Barber.',
};

const DEMO_CARWASH_APPOINTMENT_IDS = new Set(['PAK-CW-2041', 'PAK-CW-2042', 'PAK-CW-2043']);
const DEMO_BARBER_APPOINTMENT_IDS = new Set(['PAK-B-1089', 'PAK-B-1090', 'PAK-B-1091']);
const DEMO_SHOP_ORDER_IDS = new Set(['PAK-ORD-5012', 'PAK-ORD-5013', 'PAK-ORD-5014']);
const DEMO_CARWASH_SERVICE_IDS = new Set(['cw-1', 'cw-2', 'cw-3', 'cw-4']);
const DEMO_BARBER_SERVICE_IDS = new Set(['b-1', 'b-2', 'b-3', 'b-4', 'b-5', 'b-6']);

// Helper seguro para localStorage
function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Error leyendo ${key} de localStorage:`, err);
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    // Notificar eventos de cambio para reactividad
    window.dispatchEvent(new Event('pakova_storage_update'));
  } catch (err) {
    console.error(`Error guardando ${key} en localStorage:`, err);
  }
}

function removeDemoRecords<T extends { id: string }>(key: string, records: T[], demoIds: Set<string>): T[] {
  const cleaned = records.filter((record) => !demoIds.has(record.id));
  if (cleaned.length !== records.length) writeStorage(key, cleaned);
  return cleaned;
}

// =============================================================================
// GESTIÓN DE PRODUCTOS (TELEPHONE SHOP)
// =============================================================================
export function getStoredProducts(): Product[] {
  return readStorage<Product[]>(KEYS.PRODUCTS, STORE_PRODUCTS);
}

export function saveProduct(product: Product): Product[] {
  const current = getStoredProducts();
  const existingIdx = current.findIndex((p) => p.id === product.id);
  let updated: Product[];

  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = product;
  } else {
    updated = [product, ...current];
  }

  writeStorage(KEYS.PRODUCTS, updated);
  return updated;
}

export function deleteProduct(id: string): Product[] {
  const current = getStoredProducts();
  const updated = current.filter((p) => p.id !== id);
  writeStorage(KEYS.PRODUCTS, updated);
  return updated;
}

// =============================================================================
// GESTIÓN DE SERVICIOS CAR WASH
// =============================================================================
export function getStoredCarwashServices(): CarwashService[] {
  return removeDemoRecords(
    KEYS.CARWASH_SERVICES,
    readStorage<CarwashService[]>(KEYS.CARWASH_SERVICES, []),
    DEMO_CARWASH_SERVICE_IDS,
  );
}

export function saveCarwashService(service: CarwashService): CarwashService[] {
  const current = getStoredCarwashServices();
  const existingIdx = current.findIndex((s) => s.id === service.id);
  let updated: CarwashService[];

  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = service;
  } else {
    updated = [service, ...current];
  }

  writeStorage(KEYS.CARWASH_SERVICES, updated);
  return updated;
}

export function deleteCarwashService(id: string): CarwashService[] {
  const current = getStoredCarwashServices();
  const updated = current.filter((s) => s.id !== id);
  writeStorage(KEYS.CARWASH_SERVICES, updated);
  return updated;
}

export function getStoredCarwashExtras(): CarwashExtra[] {
  return readStorage<CarwashExtra[]>(KEYS.CARWASH_EXTRAS, CARWASH_EXTRAS);
}

export function saveStoredCarwashExtra(extra: CarwashExtra): CarwashExtra[] {
  const current = getStoredCarwashExtras();
  const updated = current.map((item) => item.id === extra.id ? extra : item);
  writeStorage(KEYS.CARWASH_EXTRAS, updated);
  return updated;
}

// =============================================================================
// GESTIÓN DE TURNOS CAR WASH
// =============================================================================
export function getStoredCarwashAppointments(): CarwashAppointmentRecord[] {
  return removeDemoRecords(
    KEYS.CARWASH_APPOINTMENTS,
    readStorage<CarwashAppointmentRecord[]>(KEYS.CARWASH_APPOINTMENTS, []),
    DEMO_CARWASH_APPOINTMENT_IDS,
  );
}

export function saveCarwashAppointment(
  appointment: CarwashAppointmentRecord
): CarwashAppointmentRecord[] {
  const current = getStoredCarwashAppointments();
  const existingIdx = current.findIndex((a) => a.id === appointment.id);
  let updated: CarwashAppointmentRecord[];

  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = appointment;
  } else {
    updated = [appointment, ...current];
  }

  writeStorage(KEYS.CARWASH_APPOINTMENTS, updated);
  return updated;
}

export function updateCarwashStatusLocal(
  id: string,
  status: CarwashAppointmentRecord['status']
): CarwashAppointmentRecord[] {
  const current = getStoredCarwashAppointments();
  const updated = current.map((a) => (a.id === id ? { ...a, status } : a));
  writeStorage(KEYS.CARWASH_APPOINTMENTS, updated);
  return updated;
}

export function deleteCarwashAppointmentLocal(id: string): CarwashAppointmentRecord[] {
  const current = getStoredCarwashAppointments();
  const updated = current.filter((a) => a.id !== id);
  writeStorage(KEYS.CARWASH_APPOINTMENTS, updated);
  return updated;
}

// =============================================================================
// GESTIÓN DE SERVICIOS & STAFF DE BARBERÍA
// =============================================================================
export function getStoredBarberServices(): BarberService[] {
  return removeDemoRecords(
    KEYS.BARBER_SERVICES,
    readStorage<BarberService[]>(KEYS.BARBER_SERVICES, []),
    DEMO_BARBER_SERVICE_IDS,
  );
}

export function saveBarberService(service: BarberService): BarberService[] {
  const current = getStoredBarberServices();
  const existingIdx = current.findIndex((s) => s.id === service.id);
  let updated: BarberService[];

  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = service;
  } else {
    updated = [service, ...current];
  }

  writeStorage(KEYS.BARBER_SERVICES, updated);
  return updated;
}

export function deleteBarberService(id: string): BarberService[] {
  const current = getStoredBarberServices();
  const updated = current.filter((s) => s.id !== id);
  writeStorage(KEYS.BARBER_SERVICES, updated);
  return updated;
}

export function getStoredBarberStaff(): BarberStaff[] {
  const current = readStorage<BarberStaff[]>(KEYS.BARBER_STAFF, BARBER_STAFF);
  let changed = false;
  const actualStaff = current
    .filter((staff) => {
      const shouldKeep = staff.id !== 'staff-2' && staff.id !== 'staff-3';
      if (!shouldKeep) changed = true;
      return shouldKeep;
    })
    .map((staff) => {
      if (staff.id === 'staff-1' && staff.name === 'Lucas "Blade"') {
        changed = true;
        return { ...staff, name: BARBER_STAFF[0].name };
      }
      return staff;
    });
  if (changed) {
    writeStorage(KEYS.BARBER_STAFF, actualStaff);
  }
  return actualStaff;
}

export function saveBarberStaff(staffMember: BarberStaff): BarberStaff[] {
  const current = getStoredBarberStaff();
  const existingIdx = current.findIndex((s) => s.id === staffMember.id);
  let updated: BarberStaff[];

  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = staffMember;
  } else {
    updated = [staffMember, ...current];
  }

  writeStorage(KEYS.BARBER_STAFF, updated);
  return updated;
}

export function deleteBarberStaff(id: string): BarberStaff[] {
  const current = getStoredBarberStaff();
  const updated = current.filter((s) => s.id !== id);
  writeStorage(KEYS.BARBER_STAFF, updated);
  return updated;
}

// =============================================================================
// GESTIÓN DE TURNOS BARBERÍA
// =============================================================================
export function getStoredBarberAppointments(): BarberAppointmentRecord[] {
  return removeDemoRecords(
    KEYS.BARBER_APPOINTMENTS,
    readStorage<BarberAppointmentRecord[]>(KEYS.BARBER_APPOINTMENTS, []),
    DEMO_BARBER_APPOINTMENT_IDS,
  );
}

export function saveBarberAppointment(
  appointment: BarberAppointmentRecord
): BarberAppointmentRecord[] {
  const current = getStoredBarberAppointments();
  const existingIdx = current.findIndex((a) => a.id === appointment.id);
  let updated: BarberAppointmentRecord[];

  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = appointment;
  } else {
    updated = [appointment, ...current];
  }

  writeStorage(KEYS.BARBER_APPOINTMENTS, updated);
  return updated;
}

export function updateBarberStatusLocal(
  id: string,
  status: BarberAppointmentRecord['status']
): BarberAppointmentRecord[] {
  const current = getStoredBarberAppointments();
  const updated = current.map((a) => (a.id === id ? { ...a, status } : a));
  writeStorage(KEYS.BARBER_APPOINTMENTS, updated);
  return updated;
}

export function deleteBarberAppointmentLocal(id: string): BarberAppointmentRecord[] {
  const current = getStoredBarberAppointments();
  const updated = current.filter((a) => a.id !== id);
  writeStorage(KEYS.BARBER_APPOINTMENTS, updated);
  return updated;
}

// =============================================================================
// GESTIÓN DE PEDIDOS (TELEPHONE SHOP)
// =============================================================================
export function getStoredShopOrders(): ShopOrderRecord[] {
  return removeDemoRecords(
    KEYS.SHOP_ORDERS,
    readStorage<ShopOrderRecord[]>(KEYS.SHOP_ORDERS, []),
    DEMO_SHOP_ORDER_IDS,
  );
}

export function saveShopOrder(order: ShopOrderRecord): ShopOrderRecord[] {
  const current = getStoredShopOrders();
  const existingIdx = current.findIndex((o) => o.id === order.id);
  let updated: ShopOrderRecord[];

  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = order;
  } else {
    updated = [order, ...current];
  }

  writeStorage(KEYS.SHOP_ORDERS, updated);
  return updated;
}

export function updateShopOrderStatusLocal(
  id: string,
  status: ShopOrderRecord['status']
): ShopOrderRecord[] {
  const current = getStoredShopOrders();
  const updated = current.map((o) => (o.id === id ? { ...o, status } : o));
  writeStorage(KEYS.SHOP_ORDERS, updated);
  return updated;
}

export function deleteShopOrderLocal(id: string): ShopOrderRecord[] {
  const current = getStoredShopOrders();
  const updated = current.filter((o) => o.id !== id);
  writeStorage(KEYS.SHOP_ORDERS, updated);
  return updated;
}

// =============================================================================
// CONFIGURACIÓN GENERAL DEL NEGOCIO
// =============================================================================
export function getBusinessSettings(): BusinessSettings {
  const stored = readStorage<Partial<BusinessSettings>>(KEYS.SETTINGS, DEFAULT_SETTINGS);
  const settings: BusinessSettings = {
    ...DEFAULT_SETTINGS,
    ...stored,
    aboutHighlights: Array.isArray(stored.aboutHighlights)
      ? stored.aboutHighlights
      : DEFAULT_SETTINGS.aboutHighlights,
    carwashEnabled: typeof stored.carwashEnabled === 'boolean' ? stored.carwashEnabled : true,
    shopEnabled: typeof stored.shopEnabled === 'boolean' ? stored.shopEnabled : true,
    barberEnabled: typeof stored.barberEnabled === 'boolean' ? stored.barberEnabled : true,
  };
  if (settings.whatsappNumber === '595983000000') {
    const updatedSettings = { ...settings, whatsappNumber: DEFAULT_SETTINGS.whatsappNumber };
    writeStorage(KEYS.SETTINGS, updatedSettings);
    return updatedSettings;
  }
  return settings;
}

export function saveBusinessSettings(settings: BusinessSettings): BusinessSettings {
  writeStorage(KEYS.SETTINGS, settings);
  return settings;
}

// =============================================================================
// CLIENTES UNIFICADOS
// =============================================================================
export interface UnifiedClient {
  name: string;
  phone: string;
  totalAppointments: number;
  totalOrders: number;
  totalSpent: number;
  lastActivity: string;
  servicesUsed: string[];
}

export function buildUnifiedClients(
  carwash: CarwashAppointmentRecord[],
  barber: BarberAppointmentRecord[],
  orders: ShopOrderRecord[],
): UnifiedClient[] {
  const clientMap = new Map<string, UnifiedClient>();

  const getCleanPhone = (phone: string) => phone.replace(/[^\d]/g, '');

  // Procesar Carwash
  carwash.forEach((c) => {
    const key = getCleanPhone(c.client_phone) || c.client_name.toLowerCase();
    const existing = clientMap.get(key) || {
      name: c.client_name,
      phone: c.client_phone,
      totalAppointments: 0,
      totalOrders: 0,
      totalSpent: 0,
      lastActivity: c.appointment_date,
      servicesUsed: [],
    };

    existing.totalAppointments += 1;
    existing.totalSpent += Number(c.total_price) || 0;
    if (!existing.servicesUsed.includes('Car Wash')) {
      existing.servicesUsed.push('Car Wash');
    }
    clientMap.set(key, existing);
  });

  // Procesar Barbería
  barber.forEach((b) => {
    const key = getCleanPhone(b.client_phone) || b.client_name.toLowerCase();
    const existing = clientMap.get(key) || {
      name: b.client_name,
      phone: b.client_phone,
      totalAppointments: 0,
      totalOrders: 0,
      totalSpent: 0,
      lastActivity: b.appointment_date,
      servicesUsed: [],
    };

    existing.totalAppointments += 1;
    existing.totalSpent += Number(b.price) || 0;
    if (!existing.servicesUsed.includes('Barbería')) {
      existing.servicesUsed.push('Barbería');
    }
    clientMap.set(key, existing);
  });

  // Procesar Tienda
  orders.forEach((o) => {
    const key = getCleanPhone(o.client_phone) || o.client_name.toLowerCase();
    const existing = clientMap.get(key) || {
      name: o.client_name,
      phone: o.client_phone,
      totalAppointments: 0,
      totalOrders: 0,
      totalSpent: 0,
      lastActivity: o.created_at ? o.created_at.split('T')[0] : 'Reciente',
      servicesUsed: [],
    };

    existing.totalOrders += 1;
    existing.totalSpent += Number(o.total) || 0;
    if (!existing.servicesUsed.includes('Telephone Shop')) {
      existing.servicesUsed.push('Telephone Shop');
    }
    clientMap.set(key, existing);
  });

  return Array.from(clientMap.values()).sort((a, b) => b.totalSpent - a.totalSpent);
}

export function getUnifiedClients(): UnifiedClient[] {
  return buildUnifiedClients(
    getStoredCarwashAppointments(),
    getStoredBarberAppointments(),
    getStoredShopOrders(),
  );
}

export function saveClientBookingToProfile(booking: BookingAppointment): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('pakova_bookings');
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const current = Array.isArray(parsed)
      ? parsed.filter((item): item is BookingAppointment => typeof item === 'object' && item !== null && 'id' in item)
      : [];
    const withoutDup = current.filter((item) => item.id !== booking.id);
    localStorage.setItem('pakova_bookings', JSON.stringify([booking, ...withoutDup].slice(0, 50)));
  } catch (err) {
    console.warn('No se pudo guardar el resumen del turno en Mis Turnos:', err);
  }
}

// Reset to empty booking and service catalogs.
export function resetAllDataToDefault(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(STORE_PRODUCTS));
  localStorage.setItem(KEYS.CARWASH_SERVICES, JSON.stringify([]));
  localStorage.setItem(KEYS.CARWASH_EXTRAS, JSON.stringify(CARWASH_EXTRAS));
  localStorage.setItem(KEYS.CARWASH_APPOINTMENTS, JSON.stringify([]));
  localStorage.setItem(KEYS.BARBER_SERVICES, JSON.stringify([]));
  localStorage.setItem(KEYS.BARBER_STAFF, JSON.stringify(BARBER_STAFF));
  localStorage.setItem(KEYS.BARBER_APPOINTMENTS, JSON.stringify([]));
  localStorage.setItem(KEYS.SHOP_ORDERS, JSON.stringify([]));
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  window.dispatchEvent(new Event('pakova_storage_update'));
}
