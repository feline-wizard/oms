# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build and Development Commands

```bash
# Start development server with hot reload
npm run dev

# Build TypeScript to JavaScript
npm run build

# Run production build
npm start

# Database operations
npm run prisma:generate    # Generate Prisma client after schema changes
npm run prisma:migrate     # Create and run migrations (development)
npm run prisma:migrate:deploy  # Deploy migrations (production)
npm run prisma:studio      # Open Prisma Studio GUI
npx prisma migrate reset   # Reset database (development only)

# Start just the database container
docker-compose up db -d

# Start full stack with Docker
docker-compose up
```

## Architecture Overview

This is an Order Management System (OMS) backend built with Express.js, TypeScript, and Prisma ORM.

### Layer Structure

```
src/
├── index.ts          # Express app setup, route mounting
├── routes/           # Route definitions (thin, just wire controllers)
├── controllers/      # Request/response handling, validation, error formatting
├── services/         # Business logic, database operations via Prisma
├── config/           # Configuration (e.g., state machines)
├── middleware/       # Express middleware (CORS)
└── utils/            # Shared utilities
```

**Data flow:** Route → Controller → Service → Prisma → Database

### Key Utilities

- **`utils/prisma.ts`**: Singleton Prisma client with hot-reload support
- **`utils/pagination.ts`**: Offset and cursor pagination helpers, query filter building with operators (`_contains`, `_gt`, `_in`, etc.), and full-text search support

### Inventory Model (Two-Level)

Inventory is tracked at two levels:
1. **`Inventory`**: Bin-level tracking (productId + binId → quantityOnHand, allocatedQuantity)
2. **`InventorySummary`**: Warehouse-level aggregation (productId + warehouseId → totalOnHand, totalAllocated)

Available quantity = `totalOnHand - totalAllocated`

### Order State Machine

Orders follow a state machine pattern defined in `src/config/orderStateMachine.ts`:

```
PENDING → PROCESSING → PICKED → PACKED → SHIPPED → DELIVERED
    ↓         ↓          ↓        ↓
 CANCELLED  CANCELLED  CANCELLED CANCELLED
```

Each transition has an associated inventory action:
- **DEDUCT_ON_HAND**: When picked (physically removed from shelf)
- **RELEASE_ALLOCATION**: When cancelled before picking
- **RELEASE_ALLOCATION_AND_RESTORE_ON_HAND**: When cancelled after picking
- **FINALIZE_ALLOCATION**: When delivered (clears allocation)

### API Patterns

- All list endpoints support offset pagination (`?page=1&limit=20`)
- Filter operators: `field_contains`, `field_gt`, `field_gte`, `field_lt`, `field_lte`, `field_in`
- Search via `?q=term` on supported endpoints
- Status update errors return `{ error, currentStatus, validNextStatuses }`

### Database

- PostgreSQL with Prisma ORM
- Uses `fullTextSearchPostgres` preview feature
- All IDs are CUIDs
- Timestamps: `createdAt`, `updatedAt` on all models

### File Import Convention

Uses `.js` extensions in imports (ESM with NodeNext module resolution):
```typescript
import { prisma } from "../utils/prisma.js";
```
