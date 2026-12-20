# LeadPredictor

A responsive sales funnel calculator for the Programming Fundamentals with AI exam. Built with semantic HTML, CSS, and native JavaScript modules, with no external runtime dependencies or build step.

## Run

Requires Node.js 20 or newer. No package installation is necessary.

```sh
npm start
```

Open http://localhost:3000. Use `npm run dev` to restart the development server when its code changes. Set the `PORT` environment variable to use a different port. The server binds to the local machine only.

```sh
npm test
npm run check
```

## Features

- Live revenue and average-order inputs, with validation and clear error states.
- Lead and prospect response sliders from 1% to 100%, including keyboard controls.
- Prospects, leads, and customer cards with proportions relative to total prospects.
- English and Bulgarian interfaces; localized USD, EUR, BGN, and GBP formatting.
- Start/end date pickers and cumulative monthly targets, including partial months.
- Responsive SVG chart with pointer, touch, and keyboard-accessible monthly details.
- Responsive desktop, tablet, and phone layouts, visible focus states, reduced-motion support, and a screen-reader results announcement.
- Compact blue-gray dashboard matching the supplied reference: six sidebar fields, horizontal chart, three vertically stacked gray result cards, and two vertically stacked response sliders.

Currency selection changes the monetary unit and formatting; it does not fetch exchange rates or convert the entered amounts. Data remains in the browser and resets on page reload.

## Calculation rules

1. Customers = ceil(revenue goal / average order value).
2. Leads = ceil(customers × 100 / lead response rate).
3. Prospects = ceil(leads × 100 / prospect response rate).

Each stage rounds upward to whole people to meet the preceding target. The reference example (10,000 revenue, 1,000 order value, 40% lead response, 20% prospect response) produces **10 customers, 25 leads, and 125 prospects**.

Chart periods are anchored to the campaign start day, clamped to the last day of shorter months. Both campaign dates are inclusive. Cumulative targets are prorated by elapsed campaign days and rounded up; the final period always equals the result cards. These are planning estimates, assuming even outreach and constant response rates.

Amounts must be finite and between 0.01 and 1 trillion. Dates must be within 2000–2100, ordered, and cover no more than 24 monthly periods. Plans exceeding JavaScript's safe integer range are rejected. Zero response rates are excluded because they cannot produce a finite achievable funnel.

## Structure

```text
index.html                 Semantic page and form structure
src/styles.css             Theme, components, responsive layouts
src/app.js                 UI events, chart rendering, formatting
src/calculator.js          Pure calculations, dates, validation, axis scale
src/i18n.js                English and Bulgarian copy
server.mjs                 Dependency-free local static server
tests/calculator.test.mjs  Calculation and date regression tests
```

## Verification

The 11 automated tests cover the reference example, upward rounding, decimal arithmetic, response-rate boundaries, invalid inputs, oversized results, leap years, month-end anchoring, inclusive dates, duration limits, cumulative totals, and chart axis scaling. `npm run check` verifies JavaScript syntax.

Browser checks covered live inputs, both sliders, currency and language changes, zero-value validation, reversed dates, same-day and 24-month campaigns, and chart tooltips. The dashboard retains the reference's blue-gray styling and arrangement, without promotional content or a reset button.

The responsive layout uses the available viewport width and height instead of a fixed 1600px canvas. Sidebar and card widths have readable bounds; desktop and tablet panels grow with the viewport. On mobile, inputs appear above the forecast in two columns, while result cards remain vertically stacked beside the chart and sliders remain below it. Long labels, large totals, and validation messages wrap within their components.

Verified in the browser at **390 × 844**, **768 × 1024**, **1234 × 758**, and **1920 × 1080**. No horizontal overflow or overlapping fields/cards was found, including Bulgarian mobile labels, large results, and visible validation messages. Desktop and tablet dashboards fit the tested viewport heights; mobile uses normal vertical scrolling. All 11 existing tests and JavaScript syntax checks pass. This responsive update changes CSS only; calculation logic and application behavior are unchanged.
