# Configuración de Supabase para Pakova

## Crear y preparar el proyecto

1. Creá un proyecto en Supabase y guardá la contraseña de la base de datos en un gestor de contraseñas.
2. En **SQL Editor**, ejecutá `supabase/schema.sql` una sola vez para crear las tablas y datos iniciales.
3. Ejecutá, en orden por nombre, todos los archivos de `supabase/migrations/`. `20261209003000_restrict_customer_data_access.sql` limita el acceso a reservas y pedidos a administradores autenticados; `20261209004000_align_catalog_ids.sql` alinea los IDs de servicios/productos con los que usa la web.
4. En **Authentication → Users**, creá manualmente el usuario administrador. Desactivá el registro público de usuarios.
5. En **SQL Editor**, asigná el rol de administrador al correo creado:

   ```sql
   UPDATE auth.users
   SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb)
     || '{"role":"admin"}'::jsonb
   WHERE email = 'admin@tu-dominio.com';
   ```

   Cerrá y volvé a iniciar sesión después de asignar el rol para renovar el token.
6. En **Project Settings → API**, copiá la URL del proyecto y la clave pública `anon`/`publishable`. No uses nunca `service_role` en el navegador ni en variables `NEXT_PUBLIC_*`.
7. Configurá estas variables en el proveedor de despliegue (y localmente en `.env.local`):

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publica
   NEXT_PUBLIC_WHATSAPP_NUMBER=595972995266
   NEXT_PUBLIC_SITE_URL=https://pakova.vercel.app
   ```

   En Vercel, configurá `NEXT_PUBLIC_SITE_URL` con el dominio público de producción (incluyendo `https://`). Se usa para los canonical URLs, sitemap y metadatos de redes sociales. Si conectás un dominio propio, actualizá también esta variable.

## Verificación antes del lanzamiento

- Confirmá que un visitante anónimo puede crear una reserva o pedido, pero no puede leer ni modificar registros existentes.
- Confirmá que el usuario con `app_metadata.role = admin` puede acceder a `/admin` y gestionar reservas.
- Verificá en **Database → Policies** que las políticas de las tablas coincidan con el esquema y las migraciones.
- Desplegá bajo HTTPS para que el service worker y la instalación de la PWA funcionen.
- No habilites el lanzamiento con valores de ejemplo ni sin validar las operaciones desde el proyecto real.

## Riesgo pendiente

La creación pública de reservas y pedidos todavía acepta importes enviados por el navegador. No publiques compras con cobro automático hasta añadir cálculo y validación de precios del lado del servidor o de la base de datos. El catálogo y algunos ajustes del panel también mantienen almacenamiento local; la administración de barberos y las reservas/pedidos usan Supabase.
