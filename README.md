# FLIPMARKET

Marketplace + herramientas para revendedores + publicidad (FLIP ADS).
**Next.js 14 (App Router) · TypeScript · Tailwind · Supabase · Stripe · Zod.**

## Arrancar en local

```bash
npm install
npm run dev        # http://localhost:3000
```

Sin variables de entorno la app funciona en **modo demo**: datos de ejemplo guardados en
`localStorage`, sin cobros, con un aviso visible en todas las páginas.

Cuentas demo (contraseña `demo1234`): `vendedor@flipmarket.demo` (Pro),
`comprador@flipmarket.demo` (Free), `admin@flipmarket.demo` (admin).

## Pasar a producción

1. **Supabase**: crea un proyecto y ejecuta en el SQL Editor, en orden, `supabase/migrations/0001_flipmarket.sql` y `0002_grants.sql`.
   Rellena `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`.
   En Auth → URL Configuration añade `<SITE_URL>/auth/nueva-contrasena` como redirect.
   Primer admin: `update public.profiles set role = 'admin' where email = 'tu@email.com';`
2. **Stripe**: crea dos precios mensuales recurrentes (9,99 € y 24,99 €) → `STRIPE_PRICE_PRO`, `STRIPE_PRICE_BUSINESS`.
   Añade `STRIPE_SECRET_KEY`, activa el Customer Portal y crea un webhook a `<SITE_URL>/api/stripe/webhook`
   con los eventos `checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`
   → `STRIPE_WEBHOOK_SECRET`. Pon `NEXT_PUBLIC_STRIPE_ENABLED=true`.
3. **Precios (opcional)**: `EBAY_CLIENT_ID` / `EBAY_CLIENT_SECRET` activan la fuente eBay del Analizador.
4. Despliega (p. ej. Vercel) con esas variables. Ver `.env.example`.

`GET /api/status` indica qué integraciones están configuradas.

## Arquitectura

```
src/lib/data/api.ts        Contrato único de datos (DataApi)
src/lib/data/supabase.ts   Implementación real (RLS protege cada fila)
src/lib/data/demo.ts       Implementación local para el modo demo
src/lib/pricing/           Proveedores de precios (interfaz PriceProvider + eBay)
src/lib/finance.ts         Cálculos de beneficio, margen, ROI y punto de equilibrio
src/app/api/stripe/*       Checkout de suscripción, pago de campañas, portal, webhook
supabase/migrations/       Esquema, RLS, triggers de seguridad, storage
```

### Seguridad
- RLS en todas las tablas. Cada usuario solo lee sus datos privados (costes, favoritos, solicitudes, pagos, visitas).
- Triggers impiden que un usuario se suba de plan, se haga admin, verifique su tienda, active campañas,
  manipule contadores o supere el límite de anuncios de su plan (3 / 30 / 200).
- El coste de las campañas lo calcula la base de datos; solo el webhook de Stripe (service role) las activa.
- Validación de formularios con Zod en cliente y servidor; cabeceras de seguridad en `next.config.mjs`.

### Reglas de producto
- Las promociones siempre muestran la etiqueta «Publicidad».
- El Analizador nunca inventa precios: si no hay fuente conectada lo indica. Los precios de referencia
  de los vendedores exigen fuente y se muestran como «no verificado».
- Las cifras de la portada están marcadas como ejemplo.

## Pendiente / siguientes pasos
- Pagos entre comprador y vendedor (Stripe Connect). Hoy «Comprar» crea una solicitud que el vendedor acepta.
- Mensajería en tiempo real, notificaciones por email, `pg_cron` para `expire_campaigns()`.
- Más proveedores de precios (ventas cerradas, retail).
