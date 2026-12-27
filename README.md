# SpendSense

A responsive personal finance dashboard built with React, Vite, Recharts and Lucide.

## Features
- CSV import for transactions (`date`, `description`, `amount`, `transaction_type`, `category`, `payment_method`)
- Income and expense KPIs, net savings and savings rate
- Cash-flow area chart and spending category donut chart
- Transaction search, month/category filters and CSV export
- Editable category budgets
- Data-grounded spending insights
- Currency selector and responsive layout

## Screenshots

### Dashboard overview
![SpendSense dashboard overview](docs/screenshots/overview.png)

### Budget tracking
![SpendSense budget tracking](docs/screenshots/budgets.png)

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## CSV format
The app accepts CSV files with columns like:
`transaction_id,date,description,amount,transaction_type,category,payment_method`

`Debit` is treated as an expense and `Credit` as income. Amounts should be positive magnitudes. The currency is selectable in the app and is not inferred from the CSV.

## Notes
Transactions are held in browser memory for the current session. Budgets are held in React state and reset when the page reloads. Add a persistence layer before using this as a production finance product.
