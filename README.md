# Pipeline CRM

A local-first sales pipeline CRM built with Next.js, React, and Tailwind CSS. Track deals from lead to close with a Kanban board, sortable table, and analytics dashboard — all data stays in your browser via localStorage.

## Features

### Three Views

- **Board** — Drag-and-drop Kanban board with five stages: Lead, Contacted, Proposal Sent, Won, and Lost. Add deals directly to any stage column.
- **Table** — Sortable table with bulk selection. Select multiple deals to move stages, change priority, or delete in bulk. Clickable email and phone links for quick contact.
- **Dashboard** — Analytics overview with pipeline value, won revenue, win/loss ratio, pipeline funnel with drop-off rates, average time-to-close, won revenue trend chart, top active deals, win/loss reason breakdown, closing-this-month widget, and a recent activity feed.

### Deal Management

- Add deals with client name, company, email, phone, deal size, expected close date, stage, and priority
- Edit all fields inline in the deal detail modal
- Track communication history with timestamped notes
- Tag deals for custom categorization
- Record win/loss reasons when moving deals to Won or Lost

### Activity Timeline

Every change to a deal is automatically logged:
- Deal creation
- Stage changes (with from/to values)
- Priority changes
- Deal size updates
- Close date set or removed
- Notes added
- Tags added or removed
- Win/loss reasons recorded

Each deal shows how long it has been in its current stage and when it was last contacted.

### Smart Alerts

- **Stale** — No updates in 7+ days (active deals only)
- **Overdue** — Past the expected close date (active deals only)
- **Due Soon** — Expected close date within 3 days

### Filtering & Saved Views

- Search by client name, company, email, or tags
- Filter by stage and priority
- Quick filter presets: Stale Deals, Closing Soon, High Priority
- Save custom filter combinations as named views (persisted in localStorage)

### Data Portability

- Export all deals as JSON or CSV
- Import deals from JSON or CSV files
- Reset to sample data anytime

### Keyboard Shortcuts

- `/` — Focus the search bar
- `N` — Open the new deal dialog
- `Escape` — Close dialogs

### Appearance

- Light and dark mode toggle
- Responsive layout from mobile to desktop
- Built with shadcn/ui components and Lucide icons

## Tech Stack

- **Framework**: Next.js 13 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS with shadcn/ui
- **Charts**: Recharts
- **Icons**: Lucide React
- **Storage**: Browser localStorage (no backend required)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Project Structure

```
app/                    # Next.js App Router pages
components/
  crm/                  # CRM feature components
    pipeline-crm.tsx    # Main app shell and state management
    kanban-board.tsx    # Board view with drag-and-drop
    deal-table.tsx      # Table view with bulk operations
    dashboard-view.tsx  # Analytics dashboard
    deal-modal.tsx      # Deal detail editor with activity timeline
    toolbar.tsx         # Search, filters, saved views, data menu
    metrics-bar.tsx     # Top-level KPI metrics
    add-deal-dialog.tsx # New deal creation form
    ...
  ui/                   # shadcn/ui component library
lib/
  types.ts              # TypeScript types, stage/priority metadata, helper functions
  storage.ts            # localStorage persistence, CSV/JSON import/export
  sample-data.ts        # Sample deals for first-run experience
  utils.ts              # Shared utilities
```

## Data Model

Each deal contains:

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier |
| `clientName` | string | Contact name |
| `company` | string | Company name |
| `email` | string | Email address |
| `phone` | string | Phone number |
| `dealSize` | number | Deal value in dollars |
| `stage` | Stage | Pipeline stage (lead, contacted, proposal, won, lost) |
| `priority` | Priority | low, medium, or high |
| `tags` | string[] | Custom tags |
| `notes` | Note[] | Communication history entries |
| `activityLog` | ActivityEntry[] | Automatic change history |
| `expectedCloseDate` | string? | Expected close date |
| `closeReason` | string? | Win or loss reason |
| `lastContactedAt` | string? | Last note timestamp |
| `createdAt` | string | Creation timestamp |
| `updatedAt` | string | Last modification timestamp |

## License

This project is for personal use.
