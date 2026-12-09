# Deploy shop (`frontend`) + admin (`admin`) on Hostinger

API must already be live (Node Web App). Static sites call it via **`VITE_API_BASE`**.

## 1. Build on your PC

```powershell
$api = "https://touching-lightslategray-barracuda-68.hostingersite.com"

cd frontend
@"
VITE_API_BASE=$api
VITE_SITE_URL=https://YOUR-SHOP-DOMAIN.hostingersite.com
"@ | Set-Content .env.production -Encoding utf8
npm install
npm run build

cd ..\admin
@"
VITE_API_BASE=$api
"@ | Set-Content .env.production -Encoding utf8
npm install
npm run build
```

Outputs: `frontend/dist/` and `admin/dist/` (each includes `.htaccess` for React Router).

## 2. Hostinger — two static sites

Create **two** websites (or subdomains): one for **shop**, one for **admin** (PHP/HTML is fine).

For each site → **File Manager** → `public_html` → upload **contents** of the matching `dist/` folder.

## 3. Git auto-deploy (optional)

| Site   | Root directory | Framework | Build command     | Output |
|--------|----------------|-----------|-------------------|--------|
| Shop   | `frontend`     | Vite      | `npm run build`   | `dist` |
| Admin  | `admin`        | Vite      | `npm run build`   | `dist` |

Add **environment variables** on each deploy:

```env
VITE_API_BASE=https://touching-lightslategray-barracuda-68.hostingersite.com
```

(Shop only: `VITE_SITE_URL=https://your-shop-url`)

## 4. API CORS

On the **Node API** site → **Environment variables** → set `CORS_ORIGINS` to both frontends (comma-separated, exact `https://` URLs):

```env
CORS_ORIGINS=https://your-shop.hostingersite.com,https://your-admin.hostingersite.com
```

Redeploy the API after changing CORS.

## 5. Test

- Shop: open home → products load.
- Admin: login `admin@toyculture.com` / `Admin@123`.
- If browser shows CORS errors, fix `CORS_ORIGINS` URLs.