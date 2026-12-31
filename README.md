# TradeZilla System

A free local trading journal web app with original design and code. It is inspired by modern trading journal workflows but does not copy TradeZilla assets text or exact design.

## Features

- Dashboard stats total trades win rate net profit profit factor rule breaks best trade worst trade streak
- Equity curve chart with canvas
- Trade log add edit delete
- Filters by pair result rule break and search
- Calendar view with daily trade count and profit
- Analytics by pair setup mistake emotion
- Daily tracker
- Payout tracker
- Rules page with custom rules
- Import export CSV and JSON
- localStorage persistence in browser

## Run on localhost

Open terminal inside this folder and run:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

You can also open `index.html` directly in browser.

## Deploy on GitHub Pages

1. Create a new GitHub repository.
2. Upload `index.html`, `styles.css`, `app.js`, and `README.md`.
3. Go to repository Settings.
4. Open Pages.
5. Select branch `main` and folder `/root`.
6. Save.
7. GitHub will give you a public link.

## Data safety

Data saves in your browser localStorage. Export JSON regularly for backup. Import JSON to restore on another browser or PC.

## Extended modules

- Reports by pair strategy setup tags mistake emotion day discipline
- Notebook for pre market plan post session review weekly review loss recap
- Playbooks and strategies linked to trades by strategy name
- Trade replay placeholder using stored entry exit stop loss take profit
- Backtesting journal
- Prop firm account tracker with fees resets payouts drawdown left net profit
- No sign in. Localhost only. Fast trade logging from dashboard.
