# LeadPredictor

A responsive sales funnel calculator for the Programming Fundamentals with AI exam. Built with semantic HTML, CSS, and native JavaScript modules, with no external runtime dependencies. Local development needs no build step; deployment uses a dependency-free copy script.

## Run

Requires Node.js 20 or newer. No package installation is necessary.

```sh
npm start
```

Open http://localhost:3000. Use `npm run dev` to restart the development server when its code changes. Set the `PORT` environment variable to use a different port. The server binds to the local machine only.

```sh
npm test
npm run check
npm run build
```

## Static build and Netlify deployment

Run `npm run build` to generate `dist/index.html` and a complete copy of `src/`, including JavaScript modules, styles, and all language flag SVGs. Each build replaces the generated `dist/` directory, so stale assets are removed. The script uses only Node.js built-ins and works independently of the current working directory. Development files, tests, screenshots, and `server.mjs` are not published. `dist/` is ignored by Git.

When you are ready to deploy, connect the project repository to Netlify and use the repository root as the base directory. The checked-in `netlify.toml` specifies:

- Build command: `npm run build`
- Publish directory: `dist`
- Build Node.js version: `22`

Netlify serves only the generated static files; no application server, functions, environment secrets, or runtime dependencies are required. The configuration follows [Netlify's build configuration documentation](https://docs.netlify.com/build/configure-builds/overview/). No deployment is performed by `npm run build`.

To preview the production files independently of `server.mjs`, serve **dist as the web root** using any static HTTP server. For example, if Python 3 is installed:

```sh
npm run build
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4173. Use HTTP rather than opening `index.html` directly, because the app uses JavaScript modules and root-relative asset URLs. `npm start` and `npm run dev` remain unchanged for local development.

The generated build was browser-tested through Python's static server with `dist/` as its root, independently of `server.mjs`. Checks passed for initial totals, live revenue changes, both keyboard sliders, dynamic chart periods, date formatting and validation, all three languages and SVG flags, EUR/GBP selection, and keyboard chart tooltips. No browser errors or warnings were observed. The project has not been deployed.

## Features

- Live revenue and average-order inputs, with validation and clear error states.
- Lead and prospect response sliders from 1% to 100%, including keyboard controls.
- Prospects, leads, and customer cards with proportions relative to total prospects.
- English, Bulgarian, and Spanish (Español) interfaces; localized USD, EUR, and GBP formatting.
- Start/end date pickers and cumulative monthly targets, including partial months.
- Responsive SVG chart with pointer, touch, and keyboard-accessible monthly details.
- Responsive desktop, tablet, and phone layouts, visible focus states, reduced-motion support, and a screen-reader results announcement.
- Compact blue-gray dashboard matching the supplied reference: six sidebar fields, horizontal chart, three vertically stacked gray result cards, and two vertically stacked response sliders.

Supported currencies are US Dollar (USD), Euro (EUR), and British Pound (GBP) in all three languages. Currency selection changes the monetary unit and formatting; it does not fetch exchange rates or convert the entered amounts. Data remains in the browser and resets on page reload.

## Languages

Choose **English**, **Български**, or **Español** in the language selector. The entire interface, result cards, validation messages, chart axes, tooltips, page title, and accessibility text update immediately. Switching language preserves campaign inputs, currency, and calculated targets.

The language selector uses a custom accessible combobox with bundled US, Bulgarian, and Spanish SVG flags in both the selected value and every menu option. Flags do not depend on operating-system emoji fonts. Use Enter/Space or arrow keys to open, arrows or Home/End to navigate, and type a language name to find it. Enter/Space selects; Escape cancels; Tab selects and moves focus forward. Clicking outside dismisses the menu, and choosing an option returns focus to the control. The original native select remains as a fallback before JavaScript initializes.

English uses `en-US`, Bulgarian uses `bg-BG`, and Spanish uses `es-ES`. Spanish formats include `25.000` people, `40,00 %` response rates, and tooltip dates such as `8 may 2026`. Chart abbreviations and currency symbols use the same selected locale.

Campaign fields display `DD-MMM-YYYY`: `08-May-2026` / `04-Nov-2026` in English, `08-май-2026` / `04-ное-2026` in Bulgarian, and `08-may-2026` / `04-nov-2026` in Spanish. A decorative formatted layer covers the original native date input, which retains its ISO value, label, validation constraints, and keyboard focus. Clicking the field or pressing Enter, Space, or Alt+Down requests the native calendar. Typing or using arrow keys reveals the native segmented editor; leaving the field restores the formatted display. Browsers without `showPicker()` fall back to that native editor. Calendar popups and the active native editor use browser/operating-system formatting. Without JavaScript, the original date input remains visible.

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
src/i18n.js                English, Bulgarian and Spanish copy; locale formatters
src/language-picker.js     Accessible language menu and keyboard/focus handling
src/flags/                 Local SVG language flags
server.mjs                 Dependency-free local static server
build.mjs                  Dependency-free static build into dist/
netlify.toml               Netlify build and publish settings
tests/build.test.mjs       Static build contents and clean-rebuild checks
tests/calculator.test.mjs  Calculation and date regression tests
tests/i18n.test.mjs        Language coverage and locale-formatting regression tests
tests/date-format.test.mjs Campaign date display and time-zone regression tests
```

