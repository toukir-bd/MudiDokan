# MudiDokan

MudiDokan is a small-store inventory and checkout workspace built with Next.js. Its interface follows the dark, lime-accented Relvo AOS visual style.

## Current starter features

- Add products with SKU, barcode/QR value, bought price, selling price, and starting stock.
- Import products from CSV. The first row should contain `name,sku,barcode,buy price,sell price,stock` (header names are case-insensitive).
- Add products to a cart by clicking, entering a SKU/barcode, or scanning a QR code/barcode with a supported browser camera.
- Complete sales, decrement inventory, and review sold items and margin.
- Data currently persists in this browser's local storage. This is a usable single-browser starter, not the connected multi-device Supabase deployment yet.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Supabase setup needed for shared, secure data

The current UI is local-only. Before using real store data or multiple staff/devices, create a Supabase project and run [`supabase/mudidokan.sql`](supabase/mudidokan.sql). Then provide these as local environment variables (never commit their values):

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY` (server-side only)
- `MUDIDOKAN_ADMIN_USERNAME`
- `MUDIDOKAN_ADMIN_PASSWORD`
- `MUDIDOKAN_SESSION_SECRET` (random, at least 32 characters)

The next integration step is to connect the UI to authenticated server routes backed by Supabase and migrate browser data once. The existing AOS uses a custom owner session with Supabase storage; it does not use NextAuth. MudiDokan can follow that same setup.

## CSV example

```csv
name,sku,barcode,buy price,sell price,stock
Rice 5kg,RICE-5,8901234567890,520,590,24
```
