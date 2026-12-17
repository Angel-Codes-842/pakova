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

CREATE TABLE IF NOT EXISTS public.carwash_extras (
  id TEXT PRIMARY KEY CHECK (id IN ('engine', 'scent')),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  description TEXT NOT NULL CHECK (char_length(description) <= 500),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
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
  service_ids TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(service_ids) <= 10),
  service_details JSONB NOT NULL DEFAULT '[]'::jsonb,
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

CREATE TABLE IF NOT EXISTS public.barber_booking_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  allow_client_staff_selection BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO public.barber_booking_settings (id, allow_client_staff_selection)
VALUES (1, FALSE)
ON CONFLICT (id) DO NOTHING;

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
  service_ids TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(service_ids) <= 10),
  service_details JSONB NOT NULL DEFAULT '[]'::jsonb,
  staff_id TEXT REFERENCES public.barber_staff(id) ON DELETE SET NULL,
  appointment_date DATE NOT NULL,
  appointment_time TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmado', 'en_atencion', 'completado', 'cancelado')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS barber_appointments_availability_idx
  ON public.barber_appointments (staff_id, appointment_date, status);

CREATE TABLE IF NOT EXISTS public.business_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  business_name TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  carwash_whatsapp_number TEXT NOT NULL DEFAULT '595973342111',
  address TEXT NOT NULL,
  opening_hours TEXT NOT NULL,
  about_header_title TEXT NOT NULL,
  about_header_subtitle TEXT NOT NULL,
  about_intro_title TEXT NOT NULL,
  about_intro_body TEXT NOT NULL,
  about_carwash_title TEXT NOT NULL,
  about_carwash_description TEXT NOT NULL,
  about_shop_title TEXT NOT NULL,
  about_shop_description TEXT NOT NULL,
  about_barber_title TEXT NOT NULL,
  about_barber_description TEXT NOT NULL,
  about_highlights TEXT[] NOT NULL DEFAULT '{}',
  carwash_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  shop_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  barber_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  carwash_disabled_message TEXT NOT NULL DEFAULT 'Estamos preparando la sección de Pakova Car Wash. Muy pronto vas a poder reservar tu lavado online.',
  shop_disabled_message TEXT NOT NULL DEFAULT 'Estamos cargando el catálogo y preparando Telephone Shop. ¡Volvé pronto para descubrir todas las novedades!',
  barber_disabled_message TEXT NOT NULL DEFAULT 'Esta sección se encuentra en proceso. Muy pronto habilitaremos la reserva de turnos online para Pakova Barber.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.business_settings (
  id,
  business_name,
  whatsapp_number,
  carwash_whatsapp_number,
  address,
  opening_hours,
  about_header_title,
  about_header_subtitle,
  about_intro_title,
  about_intro_body,
  about_carwash_title,
  about_carwash_description,
  about_shop_title,
  about_shop_description,
  about_barber_title,
  about_barber_description,
  about_highlights
) VALUES (
  1,
  'Pakova',
  '595972995266',
  '595973342111',
  'Pilar, Ñeembucú, Paraguay (Ref: Conce Coiffure)',
  'Lunes a Sábados de 08:00 a 20:00 hs',
  'Sobre el Concepto Pakova',
  'Tres experiencias de primer nivel en un solo lugar',
  'Una experiencia integral para tu estilo y tu tiempo',
  'Pakova nace con una premisa simple pero revolucionaria: optimizar el tiempo de una misma persona en un solo lugar premium. Ya no necesitás coordinar días separados para lavar el auto, cortarte el pelo y buscar ese perfume importado o prenda que querías.',
  'Pakova Car Wash',
  'Tratamientos de detailing, cerámicos y lavado integral con insumos importados.',
  'Telephone Shop',
  'Perfumes de autor 100% originales, streetwear, gorras y accesorios exclusivos.',
  'Pakova Barber',
  'Sillones de cuero premium y rituales de afeitado con toallas calientes.',
  ARRAY[
    'Sistema de turnos unificado: agendá tu corte mientras lavan tu coche.',
    'PWA instalable para gestionar todo desde la pantalla de inicio de tu celular.'
  ]
)
ON CONFLICT (id) DO NOTHING;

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
  variants JSONB NOT NULL DEFAULT '[]'::jsonb,
  specs JSONB NOT NULL DEFAULT '[]'::jsonb,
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
  variant_id TEXT,
  variant_label TEXT,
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
ALTER TABLE public.carwash_extras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carwash_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_booking_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Ajustes del negocio visibles públicamente" ON public.business_settings;
CREATE POLICY "Ajustes del negocio visibles públicamente"
  ON public.business_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Administradores gestionan ajustes del negocio" ON public.business_settings;
CREATE POLICY "Administradores gestionan ajustes del negocio"
  ON public.business_settings FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
REVOKE ALL ON public.business_settings FROM PUBLIC, anon;
GRANT SELECT ON public.business_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.business_settings TO authenticated;

-- Políticas de Lectura Pública (Cualquier visitante puede ver el catálogo y servicios)
CREATE POLICY "Servicios Car Wash visibles públicamente" ON public.carwash_services FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Adicionales activos de Car Wash visibles públicamente" ON public.carwash_extras;
CREATE POLICY "Adicionales activos de Car Wash visibles públicamente"
  ON public.carwash_extras FOR SELECT TO anon, authenticated USING (is_active = TRUE);
DROP POLICY IF EXISTS "Administradores gestionan adicionales de Car Wash" ON public.carwash_extras;
CREATE POLICY "Administradores gestionan adicionales de Car Wash"
  ON public.carwash_extras FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "Vehículos Car Wash visibles públicamente" ON public.carwash_vehicle_types FOR SELECT USING (true);
CREATE POLICY "Servicios Barbería visibles públicamente" ON public.barber_services FOR SELECT USING (is_active = true);
CREATE POLICY "Barberos visibles públicamente" ON public.barber_staff FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Ajustes de barbería visibles públicamente" ON public.barber_booking_settings;
CREATE POLICY "Ajustes de barbería visibles públicamente"
  ON public.barber_booking_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Administradores gestionan ajustes de barbería" ON public.barber_booking_settings;
CREATE POLICY "Administradores gestionan ajustes de barbería"
  ON public.barber_booking_settings FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
DROP POLICY IF EXISTS "Administradores gestionan barberos" ON public.barber_staff;
CREATE POLICY "Administradores gestionan barberos"
  ON public.barber_staff FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
DROP POLICY IF EXISTS "Productos de Tienda visibles públicamente" ON public.shop_products;
CREATE POLICY "Productos de Tienda visibles públicamente" ON public.shop_products FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Administradores gestionan servicios Car Wash" ON public.carwash_services;
CREATE POLICY "Administradores gestionan servicios Car Wash"
  ON public.carwash_services FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
DROP POLICY IF EXISTS "Administradores gestionan servicios Barbería" ON public.barber_services;
CREATE POLICY "Administradores gestionan servicios Barbería"
  ON public.barber_services FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

GRANT SELECT ON public.barber_booking_settings TO anon, authenticated;
GRANT UPDATE ON public.barber_booking_settings TO authenticated;
GRANT SELECT ON public.barber_staff TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.barber_staff TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.carwash_services, public.barber_services FROM PUBLIC, anon;
GRANT SELECT ON public.carwash_services, public.barber_services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.carwash_services, public.barber_services TO authenticated;
REVOKE ALL ON public.carwash_extras FROM PUBLIC, anon;
GRANT SELECT ON public.carwash_extras TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.carwash_extras TO authenticated;

-- Solo administradores autenticados pueden consultar o gestionar datos de clientes.
CREATE POLICY "Administradores gestionan turnos Car Wash"
  ON public.carwash_appointments FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "Administradores gestionan turnos Barbería"
  ON public.barber_appointments FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "Administradores gestionan pedidos"
  ON public.shop_orders FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "Administradores gestionan items de pedido"
  ON public.shop_order_items FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

REVOKE ALL ON TABLE
  public.carwash_appointments,
  public.barber_appointments,
  public.shop_orders,
  public.shop_order_items
FROM PUBLIC, anon, authenticated;

GRANT INSERT ON TABLE
  public.carwash_appointments,
  public.barber_appointments,
  public.shop_orders,
  public.shop_order_items
TO authenticated, service_role;
REVOKE INSERT ON TABLE
  public.carwash_appointments,
  public.barber_appointments,
  public.shop_orders,
  public.shop_order_items
FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.carwash_appointments,
  public.barber_appointments,
  public.shop_orders,
  public.shop_order_items
TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. DATOS INICIALES (SEED DATA REALISTA DE PAKOVA)
-- -----------------------------------------------------------------------------
INSERT INTO public.carwash_extras (id, name, description, price, is_active) VALUES
  ('engine', 'Lavado de Motor a Vapor', 'Limpieza de motor mediante vapor.', 35000, TRUE),
  ('scent', 'Aromatizante Luxury Black Ice', 'Aromatizante para el interior del vehículo.', 15000, TRUE)
ON CONFLICT (id) DO NOTHING;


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
  ('staff-1', 'Alan Forneron(Pakova)', 'Master Barber / Especialista en Fades y Textura', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300', 4.9),
  ('staff-2', 'Mateo R.', 'Estilista & Especialista en Rituales de Barba', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300', 4.8),
  ('staff-3', 'Enzo G.', 'Cortes Clásicos, Navaja y Asesoría de Imagen', 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=300', 5.0)
ON CONFLICT (id) DO NOTHING;

UPDATE public.barber_staff SET is_active = FALSE WHERE id IN ('staff-2', 'staff-3');

-- Servicios de Barbería
INSERT INTO public.barber_services (id, name, description, price, duration_minutes, category) VALUES
  ('b-1', 'Corte Moderno / Fade', 'Degradado con máquina y tijera de alta precisión, incluye lavado relajante, peinado con pomada mate y perfilado a navaja.', 40000, 40, 'corte'),
  ('b-2', 'Corte Clásico & Tijera', 'Estilo sobrio y tradicional realizado completamente a tijera y navaja, respetando la caída natural del cabello.', 35000, 35, 'corte'),
  ('b-3', 'Perfilado de Barba & Toalla Caliente', 'Ritual tradicional de afeitado con aceites esenciales, toallas calientes al vapor, masaje facial y bálsamo hidratante.', 30000, 30, 'barba'),
  ('b-4', 'Combo VIP: Corte + Barba', 'La experiencia completa Pakova: corte personalizado y ritual de barba con toalla caliente.', 65000, 60, 'combo'),
  ('b-5', 'Tratamiento Facial & Black Mask', 'Limpieza profunda de poros, exfoliación con micropartículas y mascarilla purificante peel-off.', 35000, 25, 'especial'),
  ('b-6', 'Coloración & Camuflaje de Canas', 'Tratamiento tonalizador sutil para barba o cabello con acabado natural sin efecto teñido artificial.', 50000, 45, 'especial')
ON CONFLICT (id) DO NOTHING;

-- Productos de Telephone Shop
INSERT INTO public.shop_products (id, name, category, brand, price, description, image_url, in_stock, is_featured, volume_ml) VALUES
  ('dec-1', 'Decant 10ml - Bleu de Chanel (Eau de Parfum)', 'decants', 'Chanel', 95000, 'Porción fraccionada de 10ml (~150 atomizaciones) en atomizador de vidrio reforzado recargable.', 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&q=80&w=700', true, true, '10ml'),
  ('dec-2', 'Decant 10ml - Dior Sauvage Elixir', 'decants', 'Dior', 115000, 'La bestia de Dior en atomizador de 10ml. Máxima potencia, concentración pura de especias y maderas.', 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=700', true, true, '10ml'),
  ('dec-3', 'Decant 5ml - Creed Aventus (Millesime Francia)', 'decants', 'Creed', 135000, 'Decant de 5ml del legendario Aventus, con atomizador de bolsillo y protector metálico.', 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&q=80&w=700', true, true, '5ml'),
  ('dec-4', 'Decant 10ml - Acqua Di Giò Parfum', 'decants', 'Giorgio Armani', 85000, 'Fragancia marina profunda con incienso mineral, fraccionada en frasco atomizador hermético.', 'https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&q=80&w=700', true, false, '10ml'),
  ('dec-5', 'Decant 10ml - Tom Ford Tobacco Vanille', 'decants', 'Tom Ford', 145000, 'Edición Private Blend con hojas de tabaco, vainilla dulce y cacao en atomizador de vidrio ámbar.', 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=700', true, true, '10ml')
ON CONFLICT (id) DO NOTHING;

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
