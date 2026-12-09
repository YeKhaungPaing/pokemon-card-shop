# Holo House Cards — Pokémon card shop

A storefront for a Pokémon singles shop. Prices follow the market automatically (PriceCharting price + the shop's markup), customers order cards or request ones that aren't in stock, and the owner runs everything from an admin page with instant Telegram alerts.

> Demo project with sample data. Data is saved in the visitor's browser (localStorage), and no payments are taken.

## Features

- Shop grid with search, set filter and sort
- Cart with live stock limits and order form (self-collect, meet-up, mail)
- Card request form + "My request" status page where customers accept a price
- Admin: one markup % for the whole shop, per-card overrides, condition pricing, rounding, USD→SGD rate
- Add stock by typing a card name (pulls from the PriceCharting catalogue)
- Orders pipeline: New → Confirmed → Paid → Collected (cancelling returns stock)
- Optional real-time alerts to Telegram for new orders and requests
- Mobile-first, light and dark mode, no build step

## Run locally

Requires Node.js 18 or newer.

```bash
npm start
# open http://localhost:3000
```

There are no dependencies to install.

## Deploy to Railway

1. Push this folder to a new GitHub repository.
2. On railway.com, click **New Project → Deploy from GitHub repo** and choose the repo.
3. Railway detects Node and runs `npm start`. It sets `PORT` for you.
4. Open **Settings → Networking → Generate Domain** for a public URL, or add your own domain there.

Render, Fly.io and other Node hosts work the same way: build command none, start command `npm start`.

## Telegram alerts (optional)

1. On Telegram, message **@BotFather**, send `/newbot` and copy the token.
2. Send any message to your new bot, then open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `chat.id`.
3. In Railway, add the variables `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` (see `.env.example`).

New orders and requests are then sent to that chat. Without these variables the site still works and simply skips the alert.

## Project structure

```
server.js        Zero-dependency Node server: static files + /api/notify (Telegram)
public/index.html  The whole storefront and admin (HTML, CSS, JS)
.env.example     Environment variables
```

## Taking it to production

- Move orders, stock and requests from localStorage to a database (e.g. Supabase or Railway Postgres).
- Put the admin page behind a login.
- Add a payment provider for checkout.
- Replace the sample catalogue with a nightly sync from the PriceCharting API (token stored as a server variable).

---

Built by **@thurutun** · Want a site like this? [Message me on Telegram](https://t.me/thurutun)
