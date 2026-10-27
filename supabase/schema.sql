-- =============================================================================
-- ESQUEMA COMPLETO DE BASE DE DATOS PARA PAKOVA (SUPABASE / POSTGRESQL)
-- 3 Servicios para una misma persona: Car Wash, Telephone Shop y Pakova Barber
-- =============================================================================

-- Habilitar extensión para UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------------------------------
-- 1. TABLA: PROFILES (Clientes Unificados de Pakova)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Si usa Supabase Auth
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  default_vehicle_model TEXT,
  default_vehicle_plate TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. PAKOVA CAR WASH: VEHÍCULOS, SERVICIOS Y TURNOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.carwash_vehicle_types (
  id TEXT PRIMARY KEY, -- 'auto', 'suv', 'camioneta', 'moto'
  name TEXT NOT NULL,
  surcharge_multiplier NUMERIC(3, 2) NOT NULL DEFAULT 1.0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.carwash_services (
  id TEXT PRIMARY KEY DEFAULT ('cw-' || substr(uuid_generate_v4()::text, 1, 8)),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  base_price NUMERIC(10, 2) NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 45,
  features TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.carwash_appointments (
  id TEXT PRIMARY KEY, -- Ej: 'PAK-CW-2041'
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  vehicle_type_id TEXT REFERENCES public.carwash_vehicle_types(id),
  vehicle_model TEXT NOT NULL,
  vehicle_plate TEXT NOT NULL,
  service_id TEXT REFERENCES public.carwash_services(id),
  include_engine BOOLEAN DEFAULT FALSE,
  include_scent BOOLEAN DEFAULT FALSE,
  appointment_date DATE NOT NULL,
  appointment_time TEXT NOT NULL,
  total_price NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmado', 'en_lavado', 'listo', 'completado', 'cancelado')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. PAKOVA BARBER: SERVICIOS, BARBEROS Y TURNOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.barber_staff (
  id TEXT PRIMARY KEY DEFAULT ('staff-' || substr(uuid_generate_v4()::text, 1, 8)),
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  avatar_url TEXT,
  rating NUMERIC(2, 1) DEFAULT 5.0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.barber_services (
  id TEXT PRIMARY KEY DEFAULT ('barber-' || substr(uuid_generate_v4()::text, 1, 8)),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 40,
  category TEXT NOT NULL CHECK (category IN ('corte', 'barba', 'combo', 'especial')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.barber_appointments (
  id TEXT PRIMARY KEY, -- Ej: 'PAK-B-1089'
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  service_id TEXT REFERENCES public.barber_services(id),
  staff_id TEXT REFERENCES public.barber_staff(id) ON DELETE SET NULL,
  appointment_date DATE NOT NULL,
  appointment_time TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmado', 'en_atencion', 'completado', 'cancelado')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. TELEPHONE SHOP: PRODUCTOS, CATEGORÍAS Y PEDIDOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shop_products (
  id TEXT PRIMARY KEY DEFAULT ('prod-' || substr(uuid_generate_v4()::text, 1, 8)),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('perfumes', 'decants', 'ropa', 'accesorios', 'cuidado')),
  volume_ml TEXT,
  brand TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  in_stock BOOLEAN DEFAULT TRUE,
  stock_quantity INTEGER DEFAULT 10,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shop_orders (
  id TEXT PRIMARY KEY, -- Ej: 'PAK-ORD-5012'
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  delivery_type TEXT NOT NULL CHECK (delivery_type IN ('local', 'envio')),
  delivery_address TEXT,
  delivery_cost NUMERIC(10, 2) DEFAULT 0,
  subtotal NUMERIC(10, 2) NOT NULL,
  total NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmado', 'preparando', 'entregado', 'cancelado')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shop_order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id TEXT REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES public.shop_products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(10, 2) NOT NULL,
  subtotal NUMERIC(10, 2) NOT NULL
);

-- -----------------------------------------------------------------------------
-- 5. SEGURIDAD: ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carwash_vehicle_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carwash_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carwash_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_order_items ENABLE ROW LEVEL SECURITY;

-- Políticas de Lectura Pública (Cualquier visitante puede ver el catálogo y servicios)
CREATE POLICY "Servicios Car Wash visibles públicamente" ON public.carwash_services FOR SELECT USING (is_active = true);
CREATE POLICY "Vehículos Car Wash visibles públicamente" ON public.carwash_vehicle_types FOR SELECT USING (true);
CREATE POLICY "Servicios Barbería visibles públicamente" ON public.barber_services FOR SELECT USING (is_active = true);
CREATE POLICY "Barberos visibles públicamente" ON public.barber_staff FOR SELECT USING (is_active = true);
CREATE POLICY "Productos de Tienda visibles públicamente" ON public.shop_products FOR SELECT USING (in_stock = true);

-- Políticas de Creación Pública (Los clientes pueden reservar y comprar)
CREATE POLICY "Clientes pueden agendar Car Wash" ON public.carwash_appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Clientes pueden agendar Barbería" ON public.barber_appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Clientes pueden crear pedidos" ON public.shop_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Clientes pueden crear items de pedido" ON public.shop_order_items FOR INSERT WITH CHECK (true);

-- Políticas de Lectura y Actualización para Administración (Admin Panel)
CREATE POLICY "Gestión de turnos Car Wash" ON public.carwash_appointments FOR SELECT USING (true);
CREATE POLICY "Actualizar turnos Car Wash" ON public.carwash_appointments FOR UPDATE USING (true);

CREATE POLICY "Gestión de turnos Barbería" ON public.barber_appointments FOR SELECT USING (true);
CREATE POLICY "Actualizar turnos Barbería" ON public.barber_appointments FOR UPDATE USING (true);

CREATE POLICY "Gestión de pedidos Tienda" ON public.shop_orders FOR SELECT USING (true);
CREATE POLICY "Actualizar pedidos Tienda" ON public.shop_orders FOR UPDATE USING (true);
CREATE POLICY "Gestión de items de pedidos" ON public.shop_order_items FOR SELECT USING (true);

-- -----------------------------------------------------------------------------
-- 6. DATOS INICIALES (SEED DATA REALISTA DE PAKOVA)
-- -----------------------------------------------------------------------------

-- Tipos de Vehículo
INSERT INTO public.carwash_vehicle_types (id, name, surcharge_multiplier) VALUES
  ('auto', 'Auto / Sedán / Hatchback', 1.00),
  ('suv', 'SUV / Crossover / Monovolumen', 1.25),
  ('camioneta', 'Camioneta 4x4 / Pick-up grande', 1.50),
  ('moto', 'Moto / Scooter', 0.70)
ON CONFLICT (id) DO NOTHING;

-- Servicios de Car Wash
INSERT INTO public.carwash_services (id, name, description, base_price, duration_minutes, features) VALUES
  ('cw-1', 'Lavado General Premium', 'Lavado exterior a mano con shampoo PH neutro, secado con microfibra, aspirado integral y cubiertas satinadas.', 8000, 45, ARRAY['Espuma Snow Foam', 'Aspirado profundo', 'Limpieza cristales', 'Efecto mate en ruedas']),
  ('cw-2', 'Detailing Profesional Interior + Exterior', 'Limpieza con vapor de conductos y tapizados, descontaminado férrico de llantas y sellador de 3 meses.', 17500, 90, ARRAY['Lavado General completo', 'Descontaminado férrico', 'Vapor en tapizados', 'Sellador acrílico']),
  ('cw-3', 'Cuidado & Protección Cerámica 9H', 'Corrección de pintura paso 1 anti micro-rayas y aplicación de recubrimiento cerámico ultra-brillante.', 32000, 180, ARRAY['Corrección de laca', 'Cerámico alta dureza', 'Repelencia de agua', 'Nutrición plásticos/cuero']),
  ('cw-4', 'Lavado de Motor & Chasis a Vapor', 'Limpieza técnica de vano motor con vapor seco a alta presión y dieléctrico para componentes eléctricos.', 12000, 60, ARRAY['Vapor seco seguro', 'Desengrasado sin solventes', 'Acondicionador satinado'])
ON CONFLICT (id) DO NOTHING;

-- Staff de Barberos
INSERT INTO public.barber_staff (id, name, role, avatar_url, rating) VALUES
  ('staff-1', 'Lucas "Blade"', 'Master Barber / Especialista en Fades y Textura', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300', 4.9),
  ('staff-2', 'Mateo R.', 'Estilista & Especialista en Rituales de Barba', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300', 4.8),
  ('staff-3', 'Enzo G.', 'Cortes Clásicos, Navaja y Asesoría de Imagen', 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=300', 5.0)
ON CONFLICT (id) DO NOTHING;

-- Servicios de Barbería
INSERT INTO public.barber_services (id, name, description, price, duration_minutes, category) VALUES
  ('barber-1', 'Corte Moderno / Fade', 'Degradado con máquina y tijera, incluye lavado relajante, peinado y perfilado a navaja.', 6000, 40, 'corte'),
  ('barber-2', 'Corte Clásico & Tijera', 'Estilo sobrio y tradicional realizado con tijera y navaja respetando la caída natural.', 5500, 35, 'corte'),
  ('barber-3', 'Perfilado de Barba & Toalla Caliente', 'Ritual de afeitado con aceites esenciales, toallas calientes al vapor y bálsamo.', 4500, 30, 'barba'),
  ('barber-4', 'Combo VIP: Corte + Barba + Bebida', 'La experiencia completa Pakova con café de especialidad o cerveza de cortesía.', 9500, 60, 'combo'),
  ('barber-5', 'Tratamiento Facial & Black Mask', 'Limpieza profunda de poros, exfoliación y mascarilla peel-off.', 4000, 25, 'especial')
ON CONFLICT (id) DO NOTHING;

-- Productos de Telephone Shop
INSERT INTO public.shop_products (id, name, category, brand, price, description, image_url, in_stock, is_featured) VALUES
  ('prod-1', 'Bleu de Chanel - Eau de Parfum (100ml)', 'perfumes', 'Chanel', 185000, 'Fragancia aromática y amaderada. Notas de cedro, sándalo y pomelo.', 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&q=80&w=700', true, true),
  ('prod-2', 'Dior Sauvage Elixir (60ml)', 'perfumes', 'Dior', 198000, 'Esencia embriagadora con acordes especiados y fondo licoroso de maderas nobles.', 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=700', true, true),
  ('prod-3', 'Acqua Di Giò Parfum (75ml)', 'perfumes', 'Giorgio Armani', 172000, 'Notas marinas intensas combinadas con incienso misterioso y romero.', 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&q=80&w=700', true, false),
  ('prod-4', 'Gorra New Era NY Yankees 9FORTY Black', 'ropa', 'New Era', 38000, 'Gorra clásica ajustable negra con bordado en relieve frontal.', 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&q=80&w=700', true, true),
  ('prod-5', 'Remera Heavyweight Oversize Noir', 'ropa', 'Telephone Streetwear', 29000, 'Algodón peinado 24/1 gramaje pesado (240gsm), corte boxy cuadrado.', 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=700', true, true),
  ('prod-6', 'Billetera Bifold Cuero Genuino Carbon', 'accesorios', 'Telephone Luxury', 22000, 'Cuero vacuno curtido con textura de fibra de carbono y protección RFID.', 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&q=80&w=700', true, false),
  ('prod-7', 'Lentes de Sol Polarizados Matte Black', 'accesorios', 'Telephone Eyewear', 32000, 'Montura de acetato negro mate con cristales polarizados UV400.', 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=80&w=700', true, false),
  ('prod-8', 'Pomada Mate Fijación Fuerte Pakova Barber', 'cuidado', 'Pakova Grooming', 12500, 'Fórmula a base de agua con fijación alta sin brillo artificial.', 'https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&q=80&w=700', true, true),
  ('prod-9', 'Aceite Nutritivo para Barba con Gotero (30ml)', 'cuidado', 'Pakova Grooming', 9500, 'Aceite de argán, jojoba y cedro para suavizar e hidratar la barba.', 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&q=80&w=700', true, false),
  ('prod-10', 'Aromatizante Premium Luxury Car Black Ice', 'cuidado', 'Pakova Detail', 8500, 'Difusor de madera noble para habitáculo de auto con aceites de alta duración.', 'https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&q=80&w=700', true, false)
ON CONFLICT (id) DO NOTHING;

-- Muestra inicial de turnos (Car Wash)
INSERT INTO public.carwash_appointments (id, client_name, client_phone, vehicle_type_id, vehicle_model, vehicle_plate, service_id, include_engine, include_scent, appointment_date, appointment_time, total_price, status, notes) VALUES
  ('PAK-CW-2041', 'Facundo Gómez', '5491155443322', 'suv', 'Toyota Hilux GR', 'AF 482 ZZ', 'cw-2', true, false, CURRENT_DATE, '15:30', 30875, 'confirmado', 'Cuidado especial con estribos laterales.'),
  ('PAK-CW-2042', 'Sofía Martínez', '5491188776655', 'auto', 'Audi A3 Sportback', 'AE 120 XD', 'cw-1', false, true, CURRENT_DATE + INTERVAL '1 day', '11:00', 12500, 'pendiente', 'Aromatizante Black Ice solicitado.')
ON CONFLICT (id) DO NOTHING;

-- Muestra inicial de turnos (Barbería)
INSERT INTO public.barber_appointments (id, client_name, client_phone, service_id, staff_id, appointment_date, appointment_time, price, status, notes) VALUES
  ('PAK-B-1089', 'Martín Benítez', '5491144332211', 'barber-4', 'staff-1', CURRENT_DATE, '17:00', 9500, 'confirmado', 'Cliente habitual, fade medio con navaja.'),
  ('PAK-B-1090', 'Joaquín Cabrera', '5491199887744', 'barber-1', 'staff-2', CURRENT_DATE + INTERVAL '1 day', '14:00', 6000, 'pendiente', 'Degradado en punta y textura.')
ON CONFLICT (id) DO NOTHING;

-- Muestra inicial de pedidos (Telephone Shop)
INSERT INTO public.shop_orders (id, client_name, client_phone, delivery_type, delivery_address, delivery_cost, subtotal, total, status, notes) VALUES
  ('PAK-ORD-5012', 'Nicolás Romero', '5491133221100', 'envio', 'Av. del Libertador 4200, Piso 8B, CABA', 3500, 214000, 217500, 'preparando', 'Tocar timbre 8B o llamar antes de subir.'),
  ('PAK-ORD-5013', 'Valeria Duarte', '5491166778899', 'local', NULL, 0, 38000, 38000, 'confirmado', 'Pasa a retirar por el local por la tarde.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.shop_order_items (order_id, product_id, product_name, quantity, unit_price, subtotal) VALUES
  ('PAK-ORD-5012', 'prod-1', 'Bleu de Chanel - Eau de Parfum (100ml)', 1, 185000, 185000),
  ('PAK-ORD-5012', 'prod-5', 'Remera Heavyweight Oversize Noir', 1, 29000, 29000),
  ('PAK-ORD-5013', 'prod-4', 'Gorra New Era NY Yankees 9FORTY Black', 1, 38000, 38000)
ON CONFLICT DO NOTHING;
