# Bedekbyte Website

The official Bedekbyte company site, built as a static website and published via GitHub Pages. The pricing page uses Paddle.js and supports Paddle Sandbox or Production mode.

## Development

Install dependencies and configure the Paddle client-side token:

```powershell
npm install
Copy-Item .env.example .env.local
```

Set `VITE_PADDLE_ENVIRONMENT` to `sandbox` with a `test_` token, or to `production` with a `live_` token. The client-side token is public by design. Never put a Paddle API key in client code or environment variables prefixed with `VITE_`.

For a live-reload preview, run `npm run dev` and open `/store/`. To serve the built static site with Python:

```powershell
npm run build
Set-Location dist
python -m http.server 8000
```

The built site is written to `dist/`.

## GitHub Pages deployment

The GitHub Actions Pages workflow builds and publishes `dist/`. For the live site, set the repository Actions variables `VITE_PADDLE_ENVIRONMENT` to `production` and `VITE_PADDLE_CLIENT_TOKEN` to the Live client-side token, then set **Settings > Pages > Build and deployment > Source** to **GitHub Actions**. The build preserves the custom-domain `CNAME`, `robots.txt`, and `sitemap.xml`.

The public pricing page uses Paddle's automatic IP-based localization; it does not send a country code. Starter, Pro, and Advanced are monthly/yearly subscriptions. Lifetime Personal is presented separately as a one-time purchase. After checkout, the welcome page displays and can copy the transaction ID from the same browser session. The Paddle default payment link is configured as `https://www.bedekbyte.com/store/`.
