# Chitra Ghar

Poster shop with cart, checkout and an orders dashboard at `/admin`. Next.js + Postgres.

## Put it online (Vercel)
1. Create an empty GitHub repository and upload these files (everything inside this folder).
2. On vercel.com choose **Add New → Project** and import the repository.
3. In the project, open **Storage**, add **Neon** (Postgres) and connect it. This sets `DATABASE_URL`.
4. In **Settings → Environment Variables** add:
   - `ADMIN_PASSWORD`: a long password for `/admin`
   - `NEXT_PUBLIC_ESEWA_ID` and `NEXT_PUBLIC_KHALTI_ID`: the numbers customers send money to
5. **Redeploy** (needed after changing variables), then place a test order and check `/admin`.

Database tables are created automatically on first use.

## Run on your computer
Copy `.env.example` to `.env.local`, fill it in, then `npm install` and `npm run dev`.

## Change posters or prices
Add a JPG to `public/posters/` and a line in `lib/catalog.js`. Prices and areas are in the same file.

## Good to know
- eSewa and Khalti are manual: the customer types a transaction ID. **Check the money arrived in your app** before pressing "Mark paid".
- An order placed on a Monday is scheduled for the following Monday.
- No delivery charge is added.
- The dashboard updates when you refresh it.
