# SpendSense — Personal Finance Dashboard

> **Make money make sense.** SpendSense is a responsive personal-finance dashboard that turns transaction records into a clear view of income, expenses, savings, category budgets, and data-based spending insights.

![SpendSense overview](docs/screenshots/01-overview.png)

## Table of contents

- [Project overview](#project-overview)
- [Application modules](#application-modules)
- [Screenshots](#screenshots)
- [How SpendSense works](#how-spendsense-works)
- [Data workflow and processing pipeline](#data-workflow-and-processing-pipeline)
- [CSV data format](#csv-data-format)
- [Calculations and business logic](#calculations-and-business-logic)
- [Technology stack](#technology-stack)
- [Run locally](#run-locally)
- [Project structure](#project-structure)
- [Current limitations and future improvements](#current-limitations-and-future-improvements)

## Project overview

SpendSense provides one workspace for exploring personal financial activity. A user imports a transaction CSV file, and the application parses the records in the browser. The processed transactions are then used to calculate financial summary values, build charts, compare expenses with category budgets, and generate short explanatory insights.

The interface uses a dark navy theme with mint-green highlights, clear cards, charts, and a responsive sidebar. The application is a front-end demonstration and currently uses local in-memory state; it does not send transaction records to a backend service.

### Project goals

- Make income and expense records easier to understand.
- Present important financial indicators in a single dashboard.
- Help users review spending by month and category.
- Compare category expenses against manually defined budgets.
- Provide simple, explainable observations based on imported data.
- Allow users to export the filtered transaction records.

## Application modules

### 1. Overview dashboard

The Overview page is the main financial summary.

**What it displays:**

- **Total income:** sum of credit/income transactions in the currently filtered records.
- **Total expenses:** sum of debit/expense transactions in the currently filtered records.
- **Net savings:** income minus expenses.
- **Savings rate:** net savings divided by income, expressed as a percentage.
- **Cash flow chart:** monthly income and expense movement.
- **Spending breakdown:** expense totals grouped by category.
- **Recent transactions:** a quick view of the latest matching records.

The month and category filters, along with transaction search, are used to focus the dashboard on a selected subset of records.

![SpendSense overview dashboard](docs/screenshots/01-overview.png)

### 2. Transactions

The Transactions page provides a table view of imported financial records.

**Main capabilities:**

- View transaction description, date, category, payment method, and amount.
- Search transaction descriptions and related text.
- Filter records by category and month.
- Distinguish income from expenses through signed amounts and styling.
- Export the currently filtered records to a CSV file.

This page is intended to make it easier to inspect individual records behind the totals and charts.

![SpendSense transactions page](docs/screenshots/02-transactions.webp)

### 3. Budgets

The Budgets page compares spending in each category with a user-defined monthly budget amount.

**Main capabilities:**

- View category budget amounts.
- View recorded spending for each category.
- See the percentage of the budget used.
- See the remaining amount.
- Add or update a category budget using the budget dialog.

The progress indicator is calculated from the category's recorded expenses and its configured budget. If spending reaches or exceeds the budget, the progress indicator changes to a warning tone.

![SpendSense budgets page](docs/screenshots/03-budgets.png)

### 4. Insights

The Insights page converts the current transaction summary into short, readable observations.

The current implementation presents three data-based insights:

- **Current cash flow:** income, expenses, and net cash flow for the selected records.
- **Largest spending category:** the category with the highest recorded expense total.
- **Savings rate:** net savings divided by recorded income.

These are rule-based calculations, not predictions from a trained machine-learning model. Each insight is derived from the transaction data currently in the application.

![SpendSense insights page](docs/screenshots/04-insights.webp)

## How SpendSense works

1. **Import:** The user selects a `.csv` transaction file.
2. **Parse:** Papa Parse reads the CSV using its header row.
3. **Normalize:** Each row is converted into a consistent transaction object. Amounts are converted to numbers, and transaction types are mapped to positive or negative values.
4. **Validate:** Rows without a usable date or numeric amount are excluded.
5. **Avoid duplicate imports:** Records matching an existing date, description, and amount combination are skipped.
6. **Filter:** The user can narrow the records by month, category, or search text.
7. **Calculate:** The application derives income, expenses, net savings, savings rate, and category totals from the filtered records.
8. **Visualize:** Recharts renders the cash-flow area chart and category spending donut chart.
9. **Compare budgets:** Expense totals are compared with the configured category budget amounts.
10. **Generate insights:** Simple rules turn the calculated totals into explanatory statements.
11. **Export:** The filtered transaction records can be downloaded as a CSV file.

## Data workflow and processing pipeline

The following pipeline describes the current client-side implementation.

```mermaid
flowchart TD
    A[User selects transaction CSV] --> B[Papa Parse reads CSV headers and rows]
    B --> C[Normalize fields and parse amount]
    C --> D[Map Credit / Income to positive values]
    C --> E[Map Debit / Expense to negative values]
    D --> F[Validate date and numeric amount]
    E --> F
    F --> G[Skip invalid rows]
    F --> H[Check duplicate transaction keys]
    H --> I[Store valid records in React state]
    I --> J[Apply month, category and search filters]
    J --> K[Calculate income, expenses and savings]
    J --> L[Aggregate expenses by category and month]
    K --> M[Overview KPI cards]
    L --> N[Charts and budget comparisons]
    K --> O[Rule-based insights]
    J --> P[Export filtered CSV]
```

### Pipeline stages explained

| Stage | Process | Output |
|---|---|---|
| 1. Data input | User uploads a CSV file through the import control. | Raw CSV file |
| 2. Parsing | Papa Parse reads rows using the first row as column headers. | JavaScript row objects |
| 3. Transformation | Amount strings are cleaned; transaction type determines the sign. | Standardized transaction objects |
| 4. Validation | Rows need a date and a finite numeric amount. | Valid transaction records |
| 5. Duplicate check | Existing and newly imported rows are compared using date, description, and amount. | New, non-duplicate records |
| 6. State management | Valid rows are added to React state. | In-memory transaction collection |
| 7. Filtering | Month, category, and search criteria are applied. | Filtered transaction collection |
| 8. Aggregation | Totals and grouped expense values are calculated with memoized computations. | KPI and chart datasets |
| 9. Presentation | Recharts and React components display the results. | Dashboard, tables, and insights |
| 10. Export | Filtered records are serialized with Papa Parse. | Downloadable CSV |

### Architecture

SpendSense currently follows a lightweight browser-based architecture:

- **Presentation layer:** React components render the navigation, cards, tables, forms, and charts.
- **Data import/export layer:** Papa Parse reads uploaded CSV files and serializes exports.
- **State and calculation layer:** React state stores the current transactions, budgets, filters, and selected page. `useMemo` derives filtered data and summary calculations.
- **Visualization layer:** Recharts displays cash flow and category spending.
- **Styling layer:** CSS controls the dark theme, layout, responsive behaviour, and visual states.

There is no server-side API, database, authentication service, or scheduled data pipeline in the current version.

## CSV data format

The application expects a CSV file with a header row. The main supported fields are:

| Column | Required? | Description |
|---|---|---|
| `date` | Yes | Transaction date. `transaction_date` is also accepted. |
| `amount` | Yes | Numeric transaction amount. Currency symbols and comma separators are cleaned before conversion. |
| `transaction_type` | Recommended | Use `Credit`/`Income` for money received and `Debit`/`Expense` for money spent. The field `type` is also accepted. |
| `description` | Optional | Transaction name or merchant. `merchant` is accepted as a fallback. |
| `category` | Optional | Expense or income category. Defaults to `Other`. |
| `payment_method` | Optional | Payment method description. |
| `transaction_id` | Optional | Unique transaction identifier. `id` is accepted as a fallback. |

### Example CSV

```csv
transaction_id,date,description,amount,transaction_type,category,payment_method
TXN001,2026-12-01,Monthly salary,6800,Credit,Salary,Bank transfer
TXN002,2026-12-02,Supermarket,86.42,Debit,Food & dining,Debit card
TXN003,2026-12-03,Online purchase,249,Debit,Shopping,Credit card
TXN004,2026-12-04,Bus pass,25,Debit,Transport,UPI
```

**Important:** Credit/income records are treated as positive amounts. Other transaction types are treated as expenses and stored as negative amounts. Use consistent date formatting, preferably `YYYY-MM-DD`.

A small sample CSV is included at `public/spendsense_sample_transactions.csv`.

## Calculations and business logic

Let:

- \(I\) = sum of positive transaction amounts (income)
- \(E\) = sum of the absolute values of negative transaction amounts (expenses)

The dashboard uses:

**Net savings**

\[
\text{Net Savings} = I - E
\]

**Savings rate**

\[
\text{Savings Rate} =
\begin{cases}
\frac{I-E}{I}\times 100, & I > 0 \\
0, & I = 0
\end{cases}
\]

**Budget usage**

\[
\text{Budget Usage (\%)} =
\frac{\text{Category Spending}}{\text{Category Budget}}\times 100
\]

**Remaining budget**

\[
\text{Remaining Budget} =
\max(0,\text{Category Budget}-\text{Category Spending})
\]

The dashboard's calculations are based on the active filters. The budget screen uses the selected records' category expense totals to determine spending progress.

## Technology stack

| Technology | Purpose |
|---|---|
| React | Component-based user interface and state |
| Vite | Development server and production build |
| JavaScript | Data transformation and application logic |
| Papa Parse | CSV import and export |
| Recharts | Financial charts and visualizations |
| Lucide React | Interface icons |
| CSS | Layout, responsive design, and theme |

## Run locally

### Prerequisites

- Node.js (LTS recommended)
- npm

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/SpendSense.git
cd SpendSense
npm install
npm run dev
```

Open the local URL printed by Vite in your terminal.

### Production build

```bash
npm run build
npm run preview
```

The optimized production files are generated in the `dist/` directory.

## Project structure

```text
SpendSense/
├── docs/
│   └── screenshots/
│       ├── 01-overview.png
│       ├── 02-transactions.webp
│       ├── 03-budgets.png
│       └── 04-insights.webp
├── public/
│   └── spendsense_sample_transactions.csv
├── src/
│   ├── main.jsx
│   └── styles.css
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
└── README.md
```

## Current limitations and future improvements

### Current limitations

- Transactions and budget settings are stored in React in-memory state. They reset when the page is refreshed.
- There is no backend database, user login, or cloud synchronization.
- Insights are rule-based summaries, not machine-learning predictions or personalized financial advice.
- Currency selection changes the display format; it does not perform live exchange-rate conversion.
- The budget amounts are manually configured and are not automatically persisted.
- CSV validation is intentionally lightweight; users should check imported records for correct dates, categories, and transaction types.

### Possible future improvements

- Add persistent storage with a database or a carefully designed local-storage layer.
- Add user authentication and secure, private multi-user workspaces.
- Add richer CSV validation, column mapping, and import preview.
- Add recurring transaction detection and monthly comparisons.
- Add budget alerts and downloadable monthly reports.
- Add additional charts, trends, and custom date-range analysis.
- Add automated tests for CSV parsing, financial calculations, filters, and budget logic.

## Privacy note

The current application processes imported transaction data in the browser and does not include a backend upload endpoint. Data is held in the active browser session and is cleared when the page is reloaded. Do not treat this demo as a secure financial record system.

## License

Add a license file before distributing or reusing this project publicly. Until then, no specific open-source license is declared.
