# Bedekbyte Website

The official Bedekbyte company site, built as a static website and published via GitHub Pages. The pricing page uses Paddle.js in sandbox mode.

## Development

Install dependencies and configure the Paddle sandbox client-side token:

```powershell
npm install
Copy-Item .env.example .env.local
```

Set `VITE_PADDLE_CLIENT_TOKEN` in `.env.local` to a Paddle Sandbox client-side token beginning with `test_`. Keep `VITE_PADDLE_ENVIRONMENT=sandbox`; the app rejects missing or non-sandbox configuration. This client-side token is public by design. Never put a Paddle API key in client code or environment variables prefixed with `VITE_`.

For a live-reload preview, run `npm run dev` and open `/store/`. To serve the built static site with Python:

```powershell
npm run build
Set-Location dist
python -m http.server 8000
```

The built site is written to `dist/`.

## GitHub Pages deployment

The GitHub Actions Pages workflow builds and publishes `dist/`. Set the repository Actions variables `VITE_PADDLE_ENVIRONMENT` to `sandbox` and `VITE_PADDLE_CLIENT_TOKEN` to the Sandbox client-side token, then set **Settings > Pages > Build and deployment > Source** to **GitHub Actions**. The build preserves the custom-domain `CNAME`, `robots.txt`, and `sitemap.xml`.

The public pricing page uses Paddle's automatic IP-based localization; it does not send a country code. Starter, Pro, and Advanced are monthly/yearly subscriptions. Lifetime Personal is presented separately as a one-time purchase. After checkout, the welcome page displays and can copy the transaction ID from the same browser session. The Paddle Sandbox default payment link is configured as `https://www.bedekbyte.com/store/`.
