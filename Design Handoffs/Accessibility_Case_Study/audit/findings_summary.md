# Accessibility Audit Findings Summary — DHL MyDHL+ (Philippines)

- **Target Website:** DHL MyDHL+ Philippines (`https://mydhl.express.dhl/ph/en/home.html`)
- **Audit Date:** 2026-11-27
- **Pages Evaluated:** Home & Quote Portal, Create a Shipment, Help & Support (Tracking page returned `net::ERR_HTTP2_PROTOCOL_ERROR`, documented as limitation)
- **Tools Used:** `axe-core` (WCAG 2.0/2.1/2.2 A & AA) via Playwright + Google Chrome Headless, plus manual keyboard Tab, focus visibility, DOM target-size, and 375px mobile reflow checks.
- **Evaluation Score:** **64.5%** (20 Passed / 31 Applicable & Evaluated; 11 Failed; 11 Not Applicable; 8 Not Tested; 5 Unable to Verify). *Evaluation score only — not a formal WCAG 2.2 AA conformance claim.*

## Issue Summary (10 Confirmed Issues)
| ID | Title | POUR | WCAG 2.2 | Severity |
|---|---|---|---|---|
| A-01 | Insufficient Text Contrast on Navigation, Stepper, and Labels | Perceivable | 1.4.3 Contrast (Minimum) (AA) | Major |
| A-02 | Severe Horizontal Overflow on Mobile Viewports (375px) | Perceivable | 1.4.10 Reflow (AA) | Major |
| A-03 | Decorative/Background Element with role="img" Lacks Alt Text | Perceivable | 1.1.1 Non-text Content (A) | Minor |
| A-04 | Invalid List Markup and Heading Hierarchy | Perceivable | 1.3.1 Info and Relationships (A) | Major |
| A-05 | Missing Skip Navigation Link | Operable | 2.4.1 Bypass Blocks (A) | Major |
| A-06 | Undersized Interactive Touch/Pointer Targets (<24x24px) | Operable | 2.5.8 Target Size (Minimum) (AA) | Minor |
| A-07 | Missing Visible Keyboard Focus Indicators on Controls | Operable | 2.4.7 Focus Visible (AA) | Major |
| A-08 | Unlabeled Postal Code Form Inputs on Shipment Creation | Understandable | 3.3.2 Labels or Instructions (A) & 4.1.2 (A) | Critical |
| A-09 | Prohibited and Unsupported ARIA Attributes on Country Selector | Robust | 4.1.2 Name, Role, Value (A) | Critical |
| A-10 | Broken ARIA Tablist and Tab Parent-Child Structure | Robust | 4.1.2 Name, Role, Value (A) & 1.3.1 (A) | Critical |
