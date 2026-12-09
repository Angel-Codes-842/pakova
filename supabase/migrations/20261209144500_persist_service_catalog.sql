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

REVOKE INSERT, UPDATE, DELETE ON public.carwash_services, public.barber_services FROM PUBLIC, anon;
GRANT SELECT ON public.carwash_services, public.barber_services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.carwash_services, public.barber_services TO authenticated;

UPDATE public.carwash_services SET is_active = false WHERE is_active = true;
UPDATE public.barber_services SET is_active = false WHERE is_active = true;
