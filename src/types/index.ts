export type ServiceCategory = 'barberia' | 'carwash' | 'tienda';

export interface BarberService {
  id: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  category: 'corte' | 'barba' | 'combo' | 'especial';
}

export interface BarberStaff {
  id: string;
  name: string;
  role: string;
  rating: number;
}

export interface VehicleType {
  id: 'auto' | 'suv' | 'camioneta' | 'moto';
  name: string;
  iconName: string;
  surchargeMultiplier: number;
}

export interface CarwashService {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  durationMinutes: number;
  features: string[];
}

export interface CarwashExtra {
  id: 'engine' | 'scent';
  name: string;
  description: string;
  price: number;
  isActive: boolean;
}

export interface BookedServiceDetail {
  serviceId: string;
  name: string;
  price: number;
  durationMinutes: number;
}

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  inStock: boolean;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  category: 'perfumes' | 'decants' | 'ropa' | 'accesorios' | 'cuidado';
  price: number;
  description: string;
  brand: string;
  image: string;
  inStock: boolean;
  featured?: boolean;
  volumeMl?: string; // Ej: '5ml', '10ml', '100ml'
  variants?: ProductVariant[];
  specs?: ProductSpec[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedVariantId?: string;
  selectedVariantLabel?: string;
}

export interface BookingAppointment {
  id: string;
  serviceType: 'barberia' | 'carwash';
  serviceName: string;
  staffName?: string;
  vehicleDetails?: {
    type: string;
    model: string;
    plate: string;
  };
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  date: string;
  time: string;
  price: number;
  status: 'confirmado' | 'en_proceso' | 'completado' | 'cancelado';
}

export interface CustomerProfile {
  name: string;
  phone: string;
  email: string;
  preferredService?: ServiceCategory;
}
