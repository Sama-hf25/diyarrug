# ديار: Turkey branch demo

A concept page for a pitch. Prices, sizes and pieces are examples, and no real payment is taken.

| File | What it does |
|---|---|
| `index.html` | The page (Arabic, right to left) |
| `styles.css` | Layout, colours, phone and tablet rules |
| `app.js` | Gallery, room view, prices, live preview, shortlist, order window, sending |
| `Code.gs` | Goes into Google Sheets, not used by the website |

To try it on your computer, keep the files together and double-click `index.html`.

## 1. Upload to GitHub
1. Create a new repository, for example `diyar-demo`. Free accounts need it to be **Public** for GitHub Pages.
2. **Add file > Upload files**, then drag in `index.html`, `styles.css` and `app.js`. Put them at the top level, not in a folder.
3. **Commit changes** to `main`.

## 2. Turn on GitHub Pages
1. **Settings > Pages > Source: Deploy from a branch**.
2. Choose `main` and `/ (root)`, then **Save**.
3. After a minute or two the page is live at `https://YOUR-USERNAME.github.io/diyar-demo/`.

## 3. Connect Google Sheets
Until this is done, the page shows a polite demo note and the copy button.

1. Create a Google Sheet. Open **Extensions > Apps Script**, replace what is there with all of `Code.gs`, and save.
2. Choose `setupSheet`, press **Run**, and approve the permission request. Two tabs appear: «الطلبات» for orders and «الاستفسارات» for shortlist inquiries. `addTestOrder` adds a sample row if you want one.
3. **Deploy > New deployment > Web app**. Execute as **Me**, access **Anyone**. Copy the URL ending in `/exec`.
4. At the top of `app.js`, paste it between the quotes and commit:

   ```js
   const SHEETS_WEB_APP_URL = "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";
   ```
5. Reload the live page and send one order. It should arrive as one row.

If you change `Code.gs` later, use **Deploy > Manage deployments > Edit > New version**. Saving alone does not update the live URL.

## 4. Change prices and pieces
Everything is at the top of `app.js`: `PRICING`, `SHAPES` (sizes), `READY` (gallery) and `CITIES`.

- **Room filter:** each piece in `READY` has `rooms`. The current suggestions are examples; the shop should confirm them.
- **WhatsApp:** put the shop's number in `STORE_WHATSAPP`, for example `905XXXXXXXXX`. While it is empty, WhatsApp opens with the message written and the visitor chooses who gets it. Nothing is sent until they press send.
- **Shortlist:** saved pieces and room notes stay in the visitor's own browser. The name and phone number are not saved there.

After changing `app.js` or `styles.css`, raise the number in `?v=2` inside `index.html` (to `?v=3`, and so on). Returning visitors then get the new files straight away.

## 5. Optional: hand over with a custom domain
1. The client buys the domain in their own name.
2. Transfer the repository: **Settings > General > Transfer ownership**. Then check that Pages is still on.
3. At the domain provider, add a `CNAME` record for `www` pointing to `THEIR-USERNAME.github.io`.
4. In **Settings > Pages > Custom domain**, enter `www.their-domain.com`, save, and turn on **Enforce HTTPS** once it is available. DNS can take up to a day.
5. The client repeats step 3 from their own Google account, so the orders belong to them.

## Before real customers use it
- Replace the example prices and confirm the free shipping line.
- The `/exec` URL is visible in `app.js`, so anyone can send rows to the sheet. That is fine for a demo; real orders need spam protection.
- The page collects names and phone numbers. Real use needs a privacy notice.
- Remove the demo notices, and the `noindex` line in `index.html` if it should appear in search.
- Payment is a placeholder. Never put bank details or secret keys in these files.
