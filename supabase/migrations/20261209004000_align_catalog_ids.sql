INSERT INTO public.barber_services (id, name, description, price, duration_minutes, category) VALUES
  ('b-1', 'Corte Moderno / Fade', 'Degradado con máquina y tijera de alta precisión, incluye lavado relajante, peinado con pomada mate y perfilado a navaja.', 40000, 40, 'corte'),
  ('b-2', 'Corte Clásico & Tijera', 'Estilo sobrio y tradicional realizado completamente a tijera y navaja, respetando la caída natural del cabello.', 35000, 35, 'corte'),
  ('b-3', 'Perfilado de Barba & Toalla Caliente', 'Ritual tradicional de afeitado con aceites esenciales, toallas calientes al vapor, masaje facial y bálsamo hidratante.', 30000, 30, 'barba'),
  ('b-4', 'Combo VIP: Corte + Barba', 'La experiencia completa Pakova: corte personalizado y ritual de barba con toalla caliente.', 65000, 60, 'combo'),
  ('b-5', 'Tratamiento Facial & Black Mask', 'Limpieza profunda de poros, exfoliación con micropartículas y mascarilla purificante peel-off.', 35000, 25, 'especial'),
  ('b-6', 'Coloración & Camuflaje de Canas', 'Tratamiento tonalizador sutil para barba o cabello con acabado natural sin efecto teñido artificial.', 50000, 45, 'especial')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  duration_minutes = EXCLUDED.duration_minutes,
  category = EXCLUDED.category;

UPDATE public.barber_appointments
SET service_id = CASE service_id
  WHEN 'barber-1' THEN 'b-1'
  WHEN 'barber-2' THEN 'b-2'
  WHEN 'barber-3' THEN 'b-3'
  WHEN 'barber-4' THEN 'b-4'
  WHEN 'barber-5' THEN 'b-5'
END
WHERE service_id IN ('barber-1', 'barber-2', 'barber-3', 'barber-4', 'barber-5');

DELETE FROM public.barber_services
WHERE id IN ('barber-1', 'barber-2', 'barber-3', 'barber-4', 'barber-5');

INSERT INTO public.shop_products (id, name, category, brand, price, description, image_url, in_stock, is_featured, volume_ml) VALUES
  ('dec-1', 'Decant 10ml - Bleu de Chanel (Eau de Parfum)', 'decants', 'Chanel', 95000, 'Porción fraccionada de 10ml (~150 atomizaciones) en atomizador de vidrio reforzado recargable.', 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&q=80&w=700', true, true, '10ml'),
  ('dec-2', 'Decant 10ml - Dior Sauvage Elixir', 'decants', 'Dior', 115000, 'La bestia de Dior en atomizador de 10ml. Máxima potencia, concentración pura de especias y maderas.', 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=700', true, true, '10ml'),
  ('dec-3', 'Decant 5ml - Creed Aventus (Millesime Francia)', 'decants', 'Creed', 135000, 'Decant de 5ml del legendario Aventus, con atomizador de bolsillo y protector metálico.', 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&q=80&w=700', true, true, '5ml'),
  ('dec-4', 'Decant 10ml - Acqua Di Giò Parfum', 'decants', 'Giorgio Armani', 85000, 'Fragancia marina profunda con incienso mineral, fraccionada en frasco atomizador hermético.', 'https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&q=80&w=700', true, false, '10ml'),
  ('dec-5', 'Decant 10ml - Tom Ford Tobacco Vanille', 'decants', 'Tom Ford', 145000, 'Edición Private Blend con hojas de tabaco, vainilla dulce y cacao en atomizador de vidrio ámbar.', 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=700', true, true, '10ml')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  brand = EXCLUDED.brand,
  price = EXCLUDED.price,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  in_stock = EXCLUDED.in_stock,
  is_featured = EXCLUDED.is_featured,
  volume_ml = EXCLUDED.volume_ml;
