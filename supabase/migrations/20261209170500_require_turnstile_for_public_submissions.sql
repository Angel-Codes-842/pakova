DROP POLICY IF EXISTS "Clientes pueden agendar Car Wash" ON public.carwash_appointments;
DROP POLICY IF EXISTS "Clientes pueden agendar Barbería" ON public.barber_appointments;
DROP POLICY IF EXISTS "Clientes pueden crear pedidos" ON public.shop_orders;
DROP POLICY IF EXISTS "Clientes pueden crear items de pedido" ON public.shop_order_items;

REVOKE INSERT ON TABLE
  public.carwash_appointments,
  public.barber_appointments,
  public.shop_orders,
  public.shop_order_items
FROM PUBLIC, anon;

GRANT INSERT ON TABLE
  public.carwash_appointments,
  public.barber_appointments,
  public.shop_orders,
  public.shop_order_items
TO authenticated, service_role;
