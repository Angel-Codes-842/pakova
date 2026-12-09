-- Run once to deactivate all currently active services.
-- This preserves the rows and any existing booking references.
BEGIN;

UPDATE public.carwash_services
SET is_active = false
WHERE is_active = true;

UPDATE public.barber_services
SET is_active = false
WHERE is_active = true;

COMMIT;
