# Everyday Utility Hub

A free, responsive, installable utility web app. It uses plain HTML, CSS and JavaScript; no framework, build step, API key, account or paid service is required.

## Included tools

- Calculator with recent history
- Length, weight, volume and temperature converter
- Percentage and discount calculator
- Date difference and add/subtract days
- Kenyan shilling budget calculator and local expense list
- Word, character and line counter
- PWA manifest and service worker for offline use
- Local browser storage for calculator history and expenses

## Run locally

1. Extract the ZIP.
2. Open the folder in VS Code or another editor.
3. For best results, run a local static server (service workers require localhost or HTTPS). For example, with Python installed:

   `python -m http.server 8000`

4. Open `http://localhost:8000`.

You can also open `index.html` directly for most tools, but offline installation will require localhost or HTTPS.

## Free deployment: GitHub Pages

1. Create or sign in to a GitHub account.
2. Create a new **public** repository, for example `everyday-utility-hub`.
3. Upload the contents of this folder to the repository root (not the enclosing folder).
4. Open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select branch `main` and folder `/ (root)`, then Save.
7. Wait for GitHub Pages to publish the site. The URL will be shown in Settings → Pages.

This app uses relative asset paths and is suitable for a GitHub Pages project URL.

## Free deployment: Cloudflare Pages

1. Create a Cloudflare account and connect the GitHub repository.
2. Choose **Workers & Pages → Create → Pages → Connect to Git**.
3. Select the repository.
4. Use framework preset **None**.
5. Leave build command blank and set output directory to `/` (or the repository root, as shown in the dashboard).
6. Deploy. Cloudflare will provide a `pages.dev` address.

Provider plan limits and terms can change; check the host's current free-plan terms before publishing.

## Install on Android

After deploying over HTTPS:
1. Open the site in Chrome.
2. Open the browser menu.
3. Choose **Install app** or **Add to Home screen** if offered.

On desktop Chrome or Edge, use the install icon in the address bar or the app's Install app button when available.

## Privacy and limitations

- No analytics, advertising, sign-in, backend or remote API is included.
- Calculator history and expense entries are stored in this browser's local storage. They do not sync between devices.
- Clearing browser site data can erase saved entries. This is a utility calculator, not accounting or tax software.
- Currency calculations use KSh as a display label; no live foreign-exchange rates are provided.
- Mellowtel is intentionally not integrated. Add it only after written confirmation that the applicable mobile SDK is production-ready and that a developer based in Kenya can receive payouts through a supported method.

## Project files

- `index.html` — app structure
- `styles.css` — responsive visual design
- `app.js` — tool logic and local storage
- `manifest.webmanifest` — installable web app metadata
- `sw.js` — offline cache
- `assets/icon.svg` — app icon
