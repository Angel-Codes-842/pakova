CREATE TABLE IF NOT EXISTS public.barber_booking_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  allow_client_staff_selection BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO public.barber_booking_settings (id, allow_client_staff_selection)
VALUES (1, FALSE)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.barber_booking_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Ajustes de barbería visibles públicamente"
  ON public.barber_booking_settings;
CREATE POLICY "Ajustes de barbería visibles públicamente"
  ON public.barber_booking_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Administradores gestionan ajustes de barbería"
  ON public.barber_booking_settings;
CREATE POLICY "Administradores gestionan ajustes de barbería"
  ON public.barber_booking_settings FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Administradores gestionan barberos"
  ON public.barber_staff;
CREATE POLICY "Administradores gestionan barberos"
  ON public.barber_staff FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

GRANT SELECT ON public.barber_booking_settings TO anon, authenticated;
GRANT UPDATE ON public.barber_booking_settings TO authenticated;
GRANT SELECT ON public.barber_staff TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.barber_staff TO authenticated;

UPDATE public.barber_staff
SET is_active = FALSE
WHERE id IN ('staff-2', 'staff-3');

-- After creating the Supabase Auth admin user, assign its role with:
-- UPDATE auth.users
-- SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'
-- WHERE email = 'admin@example.com';
