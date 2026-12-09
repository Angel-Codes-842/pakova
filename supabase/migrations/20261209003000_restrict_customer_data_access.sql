ALTER TABLE public.carwash_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Gestión de turnos Car Wash" ON public.carwash_appointments;
DROP POLICY IF EXISTS "Actualizar turnos Car Wash" ON public.carwash_appointments;
DROP POLICY IF EXISTS "Gestión de turnos Barbería" ON public.barber_appointments;
DROP POLICY IF EXISTS "Actualizar turnos Barbería" ON public.barber_appointments;
DROP POLICY IF EXISTS "Gestión de pedidos Tienda" ON public.shop_orders;
DROP POLICY IF EXISTS "Actualizar pedidos Tienda" ON public.shop_orders;
DROP POLICY IF EXISTS "Gestión de items de pedidos" ON public.shop_order_items;
DROP POLICY IF EXISTS "Administradores gestionan turnos Car Wash" ON public.carwash_appointments;
DROP POLICY IF EXISTS "Administradores gestionan turnos Barbería" ON public.barber_appointments;
DROP POLICY IF EXISTS "Administradores gestionan pedidos" ON public.shop_orders;
DROP POLICY IF EXISTS "Administradores gestionan items de pedido" ON public.shop_order_items;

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
TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.carwash_appointments,
  public.barber_appointments,
  public.shop_orders,
  public.shop_order_items
TO authenticated;

DELETE FROM public.carwash_appointments
WHERE (id = 'PAK-CW-2041' AND client_phone = '5491155443322')
   OR (id = 'PAK-CW-2042' AND client_phone = '5491188776655');
DELETE FROM public.barber_appointments
WHERE (id = 'PAK-B-1089' AND client_phone = '5491144332211')
   OR (id = 'PAK-B-1090' AND client_phone = '5491199887744');
DELETE FROM public.shop_orders
WHERE (id = 'PAK-ORD-5012' AND client_phone = '5491133221100')
   OR (id = 'PAK-ORD-5013' AND client_phone = '5491166778899');
