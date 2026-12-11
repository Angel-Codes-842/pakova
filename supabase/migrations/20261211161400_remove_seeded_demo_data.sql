BEGIN;

DELETE FROM public.carwash_appointments
WHERE (id = 'PAK-CW-2041' AND client_phone IN ('5491155443322', '595983112233'))
   OR (id = 'PAK-CW-2042' AND client_phone IN ('5491188776655', '595981556677'))
   OR (id = 'PAK-CW-2043' AND client_phone = '595971998877');

DELETE FROM public.barber_appointments
WHERE (id = 'PAK-B-1089' AND client_phone IN ('5491144332211', '595983445566'))
   OR (id = 'PAK-B-1090' AND client_phone IN ('5491199887744', '595982334455'))
   OR (id = 'PAK-B-1091' AND client_phone = '595985112244');

DELETE FROM public.shop_orders
WHERE (id = 'PAK-ORD-5012' AND client_phone IN ('5491133221100', '595983778899'))
   OR (id = 'PAK-ORD-5013' AND client_phone IN ('5491166778899', '595981665544'))
   OR (id = 'PAK-ORD-5014' AND client_phone = '5491177889900');

UPDATE public.carwash_services
SET is_active = false
WHERE id IN ('cw-1', 'cw-2', 'cw-3', 'cw-4')
  AND is_active = true;

UPDATE public.barber_services
SET is_active = false
WHERE id IN ('b-1', 'b-2', 'b-3', 'b-4', 'b-5', 'b-6')
  AND is_active = true;

COMMIT;
