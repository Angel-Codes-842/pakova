BEGIN;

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

COMMIT;
