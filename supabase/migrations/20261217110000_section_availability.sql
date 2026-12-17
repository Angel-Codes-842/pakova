BEGIN;

ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS carwash_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS shop_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS barber_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS carwash_disabled_message TEXT NOT NULL DEFAULT 'Estamos preparando la sección de Pakova Car Wash. Muy pronto vas a poder reservar tu lavado online.',
  ADD COLUMN IF NOT EXISTS shop_disabled_message TEXT NOT NULL DEFAULT 'Estamos cargando el catálogo y preparando Telephone Shop. ¡Volvé pronto para descubrir todas las novedades!',
  ADD COLUMN IF NOT EXISTS barber_disabled_message TEXT NOT NULL DEFAULT 'Esta sección se encuentra en proceso. Muy pronto habilitaremos la reserva de turnos online para Pakova Barber.';

COMMIT;
