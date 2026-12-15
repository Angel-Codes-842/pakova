ALTER TABLE public.barber_appointments
  ADD COLUMN IF NOT EXISTS service_ids TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS service_details JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.carwash_appointments
  ADD COLUMN IF NOT EXISTS service_ids TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS service_details JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE public.barber_appointments
SET service_ids = ARRAY[service_id]
WHERE service_id IS NOT NULL AND cardinality(service_ids) = 0;

UPDATE public.carwash_appointments
SET service_ids = ARRAY[service_id]
WHERE service_id IS NOT NULL AND cardinality(service_ids) = 0;

ALTER TABLE public.barber_appointments
  ADD CONSTRAINT barber_appointments_service_ids_limit
  CHECK (cardinality(service_ids) <= 10);

ALTER TABLE public.carwash_appointments
  ADD CONSTRAINT carwash_appointments_service_ids_limit
  CHECK (cardinality(service_ids) <= 10);
