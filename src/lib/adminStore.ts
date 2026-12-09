import {
  BARBER_SERVICES,
  BARBER_STAFF,
  CARWASH_SERVICES,
  STORE_PRODUCTS,
  VEHICLE_TYPES,
} from '@/data/mockData';
import {
  BarberService,
  BarberStaff,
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
  address: string;
  openingHours: string;
  instagramCarwash: string;
  instagramBarber: string;
  instagramShop: string;
}

export const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'Pakova',
  whatsappNumber: '595972995266',
  address: 'Pilar, Ñeembucú, Paraguay (Ref: Conce Coiffure)',
  openingHours: 'Lunes a Sábados de 08:00 a 20:00 hs',
  instagramCarwash: 'https://www.tiktok.com/@pakova.car.wash',
  instagramBarber: 'https://www.instagram.com/pakova_barber/',
  instagramShop: 'https://www.instagram.com/telephone_.shop/',
};

// =============================================================================
// SEED INICIAL DE TURNOS Y PEDIDOS DEMO
// =============================================================================
const INITIAL_CARWASH_APPOINTMENTS: CarwashAppointmentRecord[] = [
  {
    id: 'PAK-CW-2041',
    client_name: 'Facundo Gómez',
    client_phone: '595983112233',
    vehicle_type_id: 'suv',
    vehicle_model: 'Toyota Hilux GR',
    vehicle_plate: 'AABC 123',
    service_id: 'cw-2',
    include_engine: true,
    include_scent: false,
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '15:30',
    total_price: 240000,
    status: 'confirmado',
    notes: 'Cuidado especial con estribos laterales.',
    created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    id: 'PAK-CW-2042',
    client_name: 'Sofía Martínez',
    client_phone: '595981556677',
    vehicle_type_id: 'auto',
    vehicle_model: 'Toyota Allion',
    vehicle_plate: 'BFD 450',
    service_id: 'cw-1',
    include_engine: false,
    include_scent: true,
    appointment_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    appointment_time: '11:00',
    total_price: 65000,
    status: 'pendiente',
    notes: 'Aromatizante Black Ice solicitado.',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'PAK-CW-2043',
    client_name: 'Ignacio Rossi',
    client_phone: '595971998877',
    vehicle_type_id: 'camioneta',
    vehicle_model: 'Ford Ranger Raptor',
    vehicle_plate: 'AARZ 901',
    service_id: 'cw-3',
    include_engine: true,
    include_scent: true,
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '17:30',
    total_price: 720000,
    status: 'en_lavado',
    notes: 'Sellado cerámico completo en Pilar.',
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
  },
];

const INITIAL_BARBER_APPOINTMENTS: BarberAppointmentRecord[] = [
  {
    id: 'PAK-B-1089',
    client_name: 'Martín Benítez',
    client_phone: '595983445566',
    service_id: 'b-4',
    staff_id: 'staff-1',
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '17:00',
    price: 65000,
    status: 'confirmado',
    notes: 'Cliente habitual, fade medio con navaja.',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: 'PAK-B-1090',
    client_name: 'Joaquín Cabrera',
    client_phone: '595982334455',
    service_id: 'b-1',
    staff_id: 'staff-2',
    appointment_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    appointment_time: '14:00',
    price: 40000,
    status: 'pendiente',
    notes: 'Degradado en punta y textura.',
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
  },
  {
    id: 'PAK-B-1091',
    client_name: 'Mateo Salvatierra',
    client_phone: '595985112244',
    service_id: 'b-3',
    staff_id: 'staff-3',
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '18:30',
    price: 30000,
    status: 'en_atencion',
    notes: 'Perfilado de barba con toalla caliente.',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
];

const INITIAL_SHOP_ORDERS: ShopOrderRecord[] = [
  {
    id: 'PAK-ORD-5012',
    client_name: 'Nicolás Romero',
    client_phone: '595983778899',
    delivery_type: 'envio',
    delivery_address: 'Barrio Obrero, Pilar, Ñeembucú',
    delivery_cost: 15000,
    subtotal: 210000,
    total: 225000,
    status: 'preparando',
    notes: 'Entregar por la tarde.',
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    items: [
      {
        order_id: 'PAK-ORD-5012',
        product_name: 'Decant 10ml - Bleu de Chanel (Eau de Parfum)',
        quantity: 1,
        unit_price: 95000,
        subtotal: 95000,
      },
      {
        order_id: 'PAK-ORD-5012',
        product_name: 'Decant 10ml - Dior Sauvage Elixir',
        quantity: 1,
        unit_price: 115000,
        subtotal: 115000,
      },
    ],
  },
  {
    id: 'PAK-ORD-5013',
    client_name: 'Valeria Duarte',
    client_phone: '595981665544',
    delivery_type: 'local',
    delivery_cost: 0,
    subtotal: 180000,
    total: 180000,
    status: 'confirmado',
    notes: 'Pasa a retirar por el local (Conce Coiffure).',
    created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
    items: [
      {
        order_id: 'PAK-ORD-5013',
        product_name: 'Gorra New Era NY Yankees 9FORTY Black',
        quantity: 1,
        unit_price: 180000,
        subtotal: 180000,
      },
    ],
  },
  {
    id: 'PAK-ORD-5014',
    client_name: 'Mariano Véliz',
    client_phone: '5491177889900',
    delivery_type: 'envio',
    delivery_address: 'Olazábal 2800, Belgrano, CABA',
    delivery_cost: 3500,
    subtotal: 22000,
    total: 25500,
    status: 'pendiente',
    notes: 'Billetera Bifold para regalo de cumpleaños.',
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
    items: [
      {
        order_id: 'PAK-ORD-5014',
        product_name: 'Billetera Bifold Cuero Genuino Carbon',
        quantity: 1,
        unit_price: 22000,
        subtotal: 22000,
      },
    ],
  },
];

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
  return readStorage<CarwashService[]>(KEYS.CARWASH_SERVICES, CARWASH_SERVICES);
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

// =============================================================================
// GESTIÓN DE TURNOS CAR WASH
// =============================================================================
export function getStoredCarwashAppointments(): CarwashAppointmentRecord[] {
  return readStorage<CarwashAppointmentRecord[]>(
    KEYS.CARWASH_APPOINTMENTS,
    INITIAL_CARWASH_APPOINTMENTS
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
  const current = readStorage<BarberService[]>(KEYS.BARBER_SERVICES, BARBER_SERVICES);
  let changed = false;
  const updated = current.map((service) => {
    if (service.id === 'b-4' && service.name === 'Combo VIP: Corte + Barba + Bebida') {
      changed = true;
      return {
        ...service,
        name: BARBER_SERVICES[3].name,
        description: BARBER_SERVICES[3].description,
      };
    }
    return service;
  });
  if (changed) writeStorage(KEYS.BARBER_SERVICES, updated);
  return updated;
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
  return readStorage<BarberAppointmentRecord[]>(
    KEYS.BARBER_APPOINTMENTS,
    INITIAL_BARBER_APPOINTMENTS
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
  return readStorage<ShopOrderRecord[]>(KEYS.SHOP_ORDERS, INITIAL_SHOP_ORDERS);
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
  const settings = readStorage<BusinessSettings>(KEYS.SETTINGS, DEFAULT_SETTINGS);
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

export function getUnifiedClients(): UnifiedClient[] {
  const carwash = getStoredCarwashAppointments();
  const barber = getStoredBarberAppointments();
  const orders = getStoredShopOrders();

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

// Reset completo a datos iniciales
export function resetAllDataToDefault(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(STORE_PRODUCTS));
  localStorage.setItem(KEYS.CARWASH_SERVICES, JSON.stringify(CARWASH_SERVICES));
  localStorage.setItem(KEYS.CARWASH_APPOINTMENTS, JSON.stringify(INITIAL_CARWASH_APPOINTMENTS));
  localStorage.setItem(KEYS.BARBER_SERVICES, JSON.stringify(BARBER_SERVICES));
  localStorage.setItem(KEYS.BARBER_STAFF, JSON.stringify(BARBER_STAFF));
  localStorage.setItem(KEYS.BARBER_APPOINTMENTS, JSON.stringify(INITIAL_BARBER_APPOINTMENTS));
  localStorage.setItem(KEYS.SHOP_ORDERS, JSON.stringify(INITIAL_SHOP_ORDERS));
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  window.dispatchEvent(new Event('pakova_storage_update'));
}
