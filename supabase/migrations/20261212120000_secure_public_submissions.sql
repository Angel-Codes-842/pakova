BEGIN;

DROP POLICY IF EXISTS "Administradores gestionan productos" ON public.shop_products;
CREATE POLICY "Administradores gestionan productos"
  ON public.shop_products FOR ALL TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

REVOKE INSERT, UPDATE, DELETE ON public.shop_products FROM PUBLIC, anon;
GRANT SELECT ON public.shop_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shop_products TO authenticated;

CREATE TABLE IF NOT EXISTS public.public_submission_rate_limits (
  ip_hash TEXT PRIMARY KEY CHECK (ip_hash ~ '^[0-9a-f]{64}$'),
  window_started_at TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL CHECK (request_count > 0)
);

CREATE INDEX IF NOT EXISTS public_submission_rate_limits_window_idx
  ON public.public_submission_rate_limits (window_started_at);

ALTER TABLE public.public_submission_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.public_submission_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.public_submission_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_public_submission_rate_limit(
  p_ip_hash TEXT,
  p_limit INTEGER,
  p_window_seconds INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_count INTEGER;
  v_now TIMESTAMPTZ := pg_catalog.now();
BEGIN
  IF p_ip_hash IS NULL
     OR p_ip_hash !~ '^[0-9a-f]{64}$'
     OR p_limit IS NULL
     OR p_limit < 1
     OR p_window_seconds IS NULL
     OR p_window_seconds < 1 THEN
    RAISE EXCEPTION 'Invalid rate limit parameters.';
  END IF;

  INSERT INTO public.public_submission_rate_limits AS stored
    (ip_hash, window_started_at, request_count)
  VALUES (p_ip_hash, v_now, 1)
  ON CONFLICT (ip_hash) DO UPDATE
    SET window_started_at = CASE
          WHEN stored.window_started_at <= v_now - pg_catalog.make_interval(secs => p_window_seconds)
            THEN v_now
          ELSE stored.window_started_at
        END,
        request_count = CASE
          WHEN stored.window_started_at <= v_now - pg_catalog.make_interval(secs => p_window_seconds)
            THEN 1
          ELSE LEAST(stored.request_count + 1, p_limit + 1)
        END
  RETURNING request_count INTO current_count;

  IF pg_catalog.random() < 0.01 THEN
    DELETE FROM public.public_submission_rate_limits
    WHERE window_started_at < v_now - pg_catalog.make_interval(secs => p_window_seconds * 2);
  END IF;

  RETURN current_count <= p_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_public_submission_rate_limit(TEXT, INTEGER, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_public_submission_rate_limit(TEXT, INTEGER, INTEGER)
  TO service_role;

COMMIT;
