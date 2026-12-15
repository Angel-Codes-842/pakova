CREATE TABLE IF NOT EXISTS public.carwash_extras (
  id TEXT PRIMARY KEY CHECK (id IN ('engine', 'scent')),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  description TEXT NOT NULL CHECK (char_length(description) <= 500),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO public.carwash_extras (id, name, description, price, is_active)
VALUES
  ('engine', 'Lavado de Motor a Vapor', 'Limpieza de motor mediante vapor.', 35000, TRUE),
  ('scent', 'Aromatizante Luxury Black Ice', 'Aromatizante para el interior del vehículo.', 15000, TRUE)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.carwash_extras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Adicionales activos de Car Wash visibles públicamente" ON public.carwash_extras;
CREATE POLICY "Adicionales activos de Car Wash visibles públicamente"
  ON public.carwash_extras FOR SELECT TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Administradores gestionan adicionales de Car Wash" ON public.carwash_extras;
CREATE POLICY "Administradores gestionan adicionales de Car Wash"
  ON public.carwash_extras FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

REVOKE ALL ON public.carwash_extras FROM PUBLIC, anon;
GRANT SELECT ON public.carwash_extras TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.carwash_extras TO authenticated;
