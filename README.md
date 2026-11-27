# PRIMA | Brokerage Operations

**Development and Performance Evaluation of an Automated Customs Documentation Validation System for Brokerage Operations**  
*Target Organization: Prima Brokerage and Int'l Cargo Services, OPC*

**Live Demo:** [https://figma-make-app.crisiculus-osea.workers.dev](https://figma-make-app.crisiculus-osea.workers.dev)

---

## Overview

**PRIMA** is a web-based customs brokerage operations and automated import document validation dashboard. It assists brokerage personnel in organizing importation transactions, maintaining importer client records, collecting shipment documents, running predefined completeness and consistency checks, and monitoring operational progress.

> **Disclaimer:** Automated validation checks compare submitted documents against predefined completeness and consistency rules. They support—and do not replace—professional customs brokerage judgment or guarantee legal/regulatory compliance.

---

## Key Modules

1. **Landing Page** — Overview of platform capabilities with quick entry into the operations workspace.
2. **Overview Dashboard** — Live operational KPIs, priority *Needs Attention* queue, documentation status breakdown, latest activity feed, and recent transactions.
3. **Transactions & Transaction Detail** — Full importation ledger with segmented status filters, collapsible advanced filters, document completion progress bars, CRUD modals, and a 4-tab detail view (*Overview*, *Documents*, *Validation*, *Activity*).
4. **Clients** — Importer directory with active/inactive status tracking, contact details, and linked shipment histories.
5. **Document Management** — Guided 3-step file upload (*Transaction → Document Type → Files*), drag-and-drop picker, document preview viewer, file replacement, and status filtering.
6. **Document Validation** — Severity-ranked review queue and split-pane *Document Review* workspace pairing the document preview with validation checks, categorized discrepancies, reviewer remarks, and decision actions (*Approve*, *Request Correction*, *Reject*, *Mark as Reviewed*).
7. **Reports & Monitoring** — Multi-tab operational reporting (*Transaction Summary*, *Documents Uploaded per Week*, *Incomplete Documentation*, *Validation Results*, *Review Activity*, *Progress Bands*) with CSV and simulated PDF exports.
8. **Settings** — User profile, staff access & roles, required document checklists, validation rule configuration, and system preferences.

---

## Tech Stack

- **Frontend:** React 19, TypeScript 5.7
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** `lucide-react`
- **Build Tool:** Vite 8
- **Deployment:** Cloudflare Workers (Static Assets)

---

## Project Structure

```text
prima/
├── public/                 # Static assets & favicon
├── src/
│   ├── pages/              # Module views (Landing, Overview, Transactions, Clients, Documents, Validation, Reports, Settings)
│   ├── App.tsx             # Application shell, sidebar navigation, header, notifications & toasts
│   ├── store.tsx           # Global React Context state, mock operational dataset & validation rules
│   ├── ui.tsx              # Reusable accessible UI components (tables, modals, filters, badges, upload)
│   ├── viewer.tsx          # Simulated document field previewer with zoom & issue highlighting
│   ├── index.css           # Tailwind CSS v4 import & Black/White/Gold design tokens
│   └── main.tsx            # React root entrypoint
├── index.html              # HTML shell
├── package.json            # Scripts & dependencies
└── vite.config.ts          # Vite configuration
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (or 22+ if deploying with the Cloudflare `cf` CLI)
- **npm** or **pnpm**

### Installation & Local Development

```bash
# Install dependencies
npm install

# Start the Vite development server (default port 8443)
npm run dev
```

### Typecheck & Production Build

```bash
# Run TypeScript check
npx tsc --noEmit

# Build production bundle into dist/
npm run build
```

### Deploying to Cloudflare Workers

```bash
npm run build
npx cf deploy dist
```

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
