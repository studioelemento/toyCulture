# Login, orders & dispatch — daily operations

## Start apps (3 terminals)

```powershell
cd backendNew && npm run dev    # :5000
cd frontend && npm run dev      # :5173
cd admin && npm run dev         # :5174
```

## Logins (after `npm run seed`)

| App | URL | Account |
|-----|-----|---------|
| **Admin** | http://localhost:5174/login | `admin@toyculture.com` / `Admin@123` |
| **Shop** | http://localhost:5173 → Sign in | `customer@toyculture.com` / `Customer@123` |

## Customer: place an order

1. Browse → **Add to cart** → **Checkout**.
2. Log in if prompted.
3. Set **address** + **pincode** (e.g. `560001`).
4. Payment: **Cash on delivery** (no Razorpay needed locally).
5. Place order → status **`PLACED`** in database.

## Admin: fulfil & dispatch

1. **Orders** → find the order.
2. Status: **PLACED** → **CONFIRMED** → **PACKED** (dropdown on row or in details).
3. Open order (eye icon) → **Shipment & tracking**:
   - Carrier (e.g. BlueDart)
   - Tracking number
   - **Save & mark shipped** → **`SHIPPED`** + email (if SMTP configured).
4. Set **DELIVERED** (COD payment marked **PAID** on delivery).

## Automated smoke test (API)

With API running:

```powershell
cd backendNew
npm run test:e2e-order
```

Runs: admin login, customer COD order, CONFIRMED → PACKED → ship → DELIVERED.

```powershell
npm run test:e2e-storefront
```

Runs: customer login, order history, tracking fields, auth isolation (shop APIs).

```powershell
npm run test:e2e-shipping
```

Runs: `/api/shipping/quote` and pincode fee vs admin `ShippingSettings`.

## Status flow (reference)

```text
PLACED → CONFIRMED → PACKED → SHIPPED → DELIVERED
```

Production enforces step order; local dev is more flexible when `NODE_ENV` is not `production`.