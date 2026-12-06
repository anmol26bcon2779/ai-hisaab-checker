# AI Hisaab Checker

A clean, mobile-first accounting utility for traditional Indian retail shops to verify daily sales and cash balances from a photograph of a handwritten notebook (*hisaab*).

## Features

- **Dashboard**: Real-time totals (Sales, UPI Payments, Commissions Given, Cash Given to Suppliers, Previous Cash, Expected Balance Cash) from saved records and recent account history.
- **Upload Daily Hisaab**: Drag-and-drop, file upload (`.jpg`, `.jpeg`, `.png`), and mobile camera capture (`capture="environment"`), plus image preview, replace, and remove controls.
- **AI Notebook Extraction (Gemini Vision)**: Reads only the 7 core accounting fields (`Date`, `Sales`, `Commissions Given`, `UPI Payment`, `Cash Given to Suppliers`, `Previous Cash`, `Balance Cash`), preserves exact numbers, flags unclear/missing values for manual confirmation, and never assumes unreadable numbers are `0`.
- **Editable Review & Paise-Accurate JS Calculation Engine**: Modular accounting formula calculated strictly in integer paise using JavaScript:
  `Expected Balance Cash = Sales - Commissions Given - UPI Payment - Cash Given to Suppliers + Previous Cash`
- **Verification Report**: Clear status reporting (`Account Matched`, `Cash Short`, `Cash Excess`), exact difference in rupees, print-ready layout, and LocalStorage persistence.
- **Manual Entry Mode**: Works cleanly even when `GEMINI_API_KEY` is not configured, clearly informing the user without simulating AI extraction.
- **History**: Search by date, filter by status, view/print saved reports, and delete with confirmation.

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React
- **AI Vision**: Google Gemini Vision API (`gemini-2.5-flash` via server-side `/api/extract-hisaab`)
- **Accounting Engine**: Pure JavaScript paise-precision calculation engine
- **Persistence**: LocalStorage (abstracted behind `HisaabStorageAdapter`)
- **Deployment**: Vercel (Static Vite build + Node.js Serverless Functions)

## Security & Architecture

- The Gemini API key (`GEMINI_API_KEY`) is read **only on the server** (`api/extract-hisaab.ts` for Vercel and the Vite dev middleware in `vite.config.ts`). It is never prefixed with `VITE_` and never bundled into frontend code.
- LocalStorage persistence is abstracted behind `HisaabStorageAdapter` (`src/lib/storage.ts`) so a database backend can be swapped in later.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables (copy `.env.example` to `.env`):
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` in `.env` (optional: `GEMINI_MODEL=gemini-2.5-flash`).

3. Run locally:
   ```bash
   npm run dev
   ```

4. Run tests & production build check:
   ```bash
   npm test
   npm run build
   ```

## Deploying to Vercel

1. Push the repository to GitHub.
2. Import the repository into Vercel.
3. Add `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables.
4. Deploy (`vercel.json` is preconfigured for Vite + `/api/*` serverless functions).
