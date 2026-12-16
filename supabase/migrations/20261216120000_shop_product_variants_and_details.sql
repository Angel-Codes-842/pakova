BEGIN;

ALTER TABLE public.shop_products
  ADD COLUMN IF NOT EXISTS variants JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS specs JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.shop_order_items
  ADD COLUMN IF NOT EXISTS variant_id TEXT,
  ADD COLUMN IF NOT EXISTS variant_label TEXT;

DROP POLICY IF EXISTS "Productos de Tienda visibles públicamente" ON public.shop_products;
CREATE POLICY "Productos de Tienda visibles públicamente"
  ON public.shop_products FOR SELECT TO anon, authenticated USING (true);

COMMIT;
