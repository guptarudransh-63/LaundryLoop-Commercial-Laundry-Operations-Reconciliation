# LaundryLoop — Commercial Laundry Operations & Reconciliation Platform

**LaundryLoop** is a production-minded commercial laundry operations management platform designed for commercial laundries serving hostels, hotels, hospitals, colleges, and dining institutions.

Unlike simple dashboard mockups or generic CRUD apps, LaundryLoop enforces **physical quantity conservation**, **provenance tracking**, **non-duplicating rewash loops**, **decoupled delivery confirmations**, **audited discrepancy investigation**, and **reproducible snapshot billing**.

---

## The 10-Stage Operational Lifecycle

```
[01. Client] ──> [02. Collection Pickup] ──> [03. Bag Registration (QR/Barcode)]
       │
       └──> [04. Item Category Counting] ──> [05. Washing Batch Allocation]
                   │
                   └──> [06. Quality Inspection (Pass/Rewash/Damage)]
                               │
                               └──> [07. Outgoing Dispatch (In Transit)]
                                           │
                                           └──> [08. Client Delivery Receipt Confirmation]
                                                       │
                                                       └──> [09. Mathematical Reconciliation]
                                                                   │
                                                                   └──> [10. Snapshot Invoice & Settlement]
```

---

## Key Differentiators & Mathematical Invariants

1. **Conservation of Physical Units**:
   A garment remains one unique physical item throughout processing:
   $$\text{Received} = \text{In Storage} + \text{In Wash Batch} + \text{Under Rewash} + \text{Passed Ready} + \text{In Transit} + \text{Confirmed Delivered} + \text{Damaged} + \text{Missing}$$
2. **Rewash Non-Duplication**:
   When items require rewash due to persistent stains, they re-enter the wash cycle without duplicating intake totals or inflating processed billable volumes.
3. **Strict Allocation Limits**:
   Items can never be allocated to a washing batch or delivery trip beyond available unallocated units.
4. **Decoupled Client Delivery Confirmation**:
   An internal "Dispatched" state indicates a shipment is *in transit*. A delivery is legally and operationally confirmed only when the receiving warden, nurse, or hotel manager explicitly signs off on receipt quantities.
5. **No Silent Discrepancy Write-Offs**:
   Shortages between dispatched and confirmed items remain open disputed variances until an authorized investigation and root-cause adjustment is recorded.
6. **Immutable Movement Ledger**:
   Every inventory state change generates an append-only transaction in the `InventoryMovement` ledger.

---

## Tech Stack

- **Backend**: Node.js, Express.js, TypeScript, Mongoose ODM, Zod, JWT, Swagger/OpenAPI.
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide icons, TanStack Query, React Hook Form, Recharts.
- **Testing**: Vitest, Supertest (Unit tests, Integration tests, 14-Step Acceptance E2E tests).
- **Database**: MongoDB with index optimizations.

---

## Quick Start & Local Setup

### 1. Prerequisites
- Node.js (v18+)
- MongoDB running locally on `localhost:27017` or a MongoDB Atlas URI

### 2. Installation
```bash
# Clone the repository
git clone <repo-url>
cd "laundary system"

# Install all monorepo dependencies
npm install
```

### 3. Environment Variables
Copy `.env.example` to `server/.env`:
```env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/laundryloop
JWT_SECRET=laundryloop_super_secure_jwt_secret_change_in_production
JWT_EXPIRES_IN=7d
```

### 4. Seed the Database
Populate a complete realistic operational dataset featuring 3 institutions (Grand Ivy Hostel, Cityview Luxury Hotel, Metro Hospital) and all 8 role accounts:
```bash
npm run seed
```

### 5. Run the Application
Run both frontend and backend concurrently:
```bash
npm run dev
```
- **Frontend App**: `http://localhost:5173`
- **Backend API**: `http://localhost:5001`
- **Interactive Swagger Docs**: `http://localhost:5001/api/docs`

---

## Demo Accounts (Password for all: `password123`)

| Role | Email | Scope & Permissions |
| :--- | :--- | :--- |
| **Owner / Admin** | `admin@laundryloop.internal` | Full operational and financial access |
| **Operations Manager** | `manager@laundryloop.internal` | Client management, batches, reports |
| **Intake Staff** | `intake@laundryloop.internal` | Collections, bag labeling & item counts |
| **Processing Staff** | `processing@laundryloop.internal` | Wash batch allocation & machine cycles |
| **Quality Control Staff** | `qc@laundryloop.internal` | Inspections, rewash routing, damage exceptions |
| **Dispatch Staff** | `dispatch@laundryloop.internal` | Delivery dispatches & vehicle assignments |
| **Accounts Staff** | `accounts@laundryloop.internal` | Reconciliation statements, invoices, payments |
| **Hostel Client** | `hostel@grandhostel.internal` | Restricted Client Portal (Grand Ivy Hostel) |

*Tip: The UI includes a quick Persona Switcher in the top navigation bar to test different permissions instantly.*

---

## Automated Test Suites

Run the test suite:
```bash
npm test
```

### The 14-Step Acceptance Scenario
Simulates the prompt's reference commercial laundry scenario in `server/tests/e2e/laundry_lifecycle.test.ts`:
1. Create hostel client and configure pricing.
2. Register collection with 5 bags.
3. Record 500 pillow covers received (100 per bag).
4. Allocate eligible items to washing batch.
5. Record processing results.
6. Mark 490 passed, 5 requiring rewash, 5 damaged.
7. Reprocess 5 rewash items without double-counting.
8. Dispatch 490 eligible items.
9. Record client receipt confirmation with 2 missing items.
10. Generate reconciliation report identifying the 2-item discrepancy.
11. Investigate and resolve discrepancy with authorized workflow.
12. Generate monthly invoice for 488 confirmed items @ ₹15 + 18% GST.
13. Record partial payment of ₹5,000.
14. Verify outstanding balance (₹3,638) and dashboard metrics.

---

## API Documentation

Interactive Swagger OpenAPI 3.0 documentation is available at:
`http://localhost:5001/api/docs`

Key endpoint groups:
- `/api/v1/auth`: Authentication and session management
- `/api/v1/clients`: Institutional client & multi-location management
- `/api/v1/intake`: Collections, scannable bags, and category item counting
- `/api/v1/processing`: Processing batches and machine allocations
- `/api/v1/qc`: Quality inspections and damage exceptions
- `/api/v1/dispatches`: Outgoing dispatches and client delivery receipts
- `/api/v1/reconciliation`: Dedicated reconciliation engine & CSV export
- `/api/v1/billing`: Pricing plans, invoice generation & payment settlements
- `/api/v1/dashboard`: Live operational and financial KPIs
