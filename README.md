# BidBox — Dynamic Full Stack Development Project

A CSV-backed service marketplace demo built from the supplied synthetic BidBox EDA dataset. The website loads requirements and providers from the API, supports live search and filters, shows EDA summaries and category distribution, and stores bids in `data/bids.csv`.

## Run it

**Node.js 20+ option:** run `RUN_BIDBOX_NODE.bat`, then open <http://localhost:8080>.

**Java option:** install JDK 17+, run `RUN_BIDBOX.bat`, then serve `frontend/` at <http://localhost:5500> using `python -m http.server 5500 --directory frontend` from the project root. The Java API runs at port 8080.

## Dynamic features

- Search by city, category, requirement ID, or status.
- Filter by category and status; sort by newest or budget.
- Expand the results in batches and jump to the bid form from an open requirement.
- Requirement, provider, and bid totals load from the API.
- Average budget, bid, and rating figures update from the CSV data. Missing numeric values are median-filled to match the EDA notebook.
- Category chart is calculated from the current requirement and category records.
- Bid form choices come from existing open requirements and providers.
- Backend validates existing IDs, offer amount, and delivery days, then saves the new bid with Pending status. The bid total refreshes after submission.

## API routes

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/stats` | Row counts and median-filled EDA averages |
| GET | `/api/requirements` | Requirement data |
| GET | `/api/categories` | Category names and IDs |
| GET | `/api/providers` | Provider profiles |
| GET | `/api/bids` | Bid data |
| POST | `/api/bids` | Validate and save a bid |
| GET | `/api/reviews` | Review records |

## Project files

```
backend/src/BidBoxServer.java   Java API backend
data/                           Six supplied CSV datasets
frontend/index.html             Marketplace interface
frontend/style.css              Responsive styling and animations
frontend/app.js                 Search, filters, chart, and bid workflow
server.mjs                      No-dependency Node server option
RUN_BIDBOX.bat                  Java launcher
RUN_BIDBOX_NODE.bat              Node launcher
```

The dataset is synthetic and intended for academic practice. This prototype has no real login, payment processing, or production database.

## Where JavaScript is used

| File | Responsibility |
|---|---|
| `server.mjs` (Node.js) | Back end: reads the CSV files, serves the API, validates and saves bids |
| `frontend/app.js` | Fetches API data; builds KPIs, live board, requirement table, filters, search, sorting, "Show more", bid-details dialog, all charts, provider cards, and the bid form with validation and refresh |
| `frontend/ui.js` | Light/dark theme switch (saved in localStorage), sticky-header shadow, active menu link while scrolling, back-to-top button, toast message |
| `frontend/index.html` (inline script) | Applies the saved theme before the page paints to prevent a flash |

HTML defines the structure and `style.css` defines both themes through CSS variables; neither contains application logic.
