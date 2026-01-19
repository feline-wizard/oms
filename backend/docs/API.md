# OMS Backend API Documentation

Base URL: `http://localhost:3000`

## Table of Contents

- [Common Patterns](#common-patterns)
- [Health](#health)
- [Authentication](#authentication)
- [Users](#users)
- [Products](#products)
- [Bins](#bins)
- [Stock Adjustments](#stock-adjustments)
- [Orders](#orders)

---

## Common Patterns

### Pagination

All list endpoints support offset pagination:

```
GET /api/resource?page=1&limit=20
```

**Response format:**
```json
{
  "data": [...],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 20,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### Filtering

Use query parameters with optional operators:

| Operator | Example | Description |
|----------|---------|-------------|
| (none) | `?status=PENDING` | Exact match |
| `_contains` | `?name_contains=widget` | Contains (case-insensitive) |
| `_startsWith` | `?sku_startsWith=SKU` | Starts with |
| `_endsWith` | `?code_endsWith=001` | Ends with |
| `_gt` | `?price_gt=100` | Greater than |
| `_gte` | `?price_gte=100` | Greater than or equal |
| `_lt` | `?price_lt=500` | Less than |
| `_lte` | `?price_lte=500` | Less than or equal |
| `_in` | `?status_in=PENDING,PROCESSING` | In list (comma-separated) |
| `_not` | `?status_not=CANCELLED` | Not equal |

### Search

Use the `q` parameter for text search:

```
GET /api/products?q=widget
```

### Error Response Format

```json
{
  "error": "Error message describing what went wrong"
}
```

---

## Health

### Check Health

```
GET /health
```

**Response (200):**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

## Authentication

### Register

```
POST /api/auth/register
```

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword"
}
```

**Response (201):**
```json
{
  "message": "User created",
  "data": {
    "user": {
      "id": "clx...",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "STAFF",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Errors:**
- `400` - User already exists

---

### Login

```
POST /api/auth/login
```

**Request:**
```json
{
  "email": "john@example.com",
  "password": "securepassword"
}
```

**Response (200):**
```json
{
  "message": "User logged in",
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Errors:**
- `400` - User not found
- `400` - Invalid credentials

---

### Logout

```
POST /api/auth/logout
```

**Response (200):**
```json
{
  "message": "User logged out"
}
```

---

## Users

### Create User

```
POST /api/users
```

**Request:**
```json
{
  "email": "user@example.com",
  "name": "Jane Doe",
  "password": "securepassword",
  "role": "ADMIN"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | Yes | Unique email |
| name | string | Yes | Full name |
| password | string | Yes | Password (will be hashed) |
| role | string | No | `ADMIN` or `STAFF` (default: `STAFF`) |

**Response (201):**
```json
{
  "id": "clx...",
  "email": "user@example.com",
  "name": "Jane Doe",
  "role": "ADMIN",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z"
}
```

**Errors:**
- `400` - Missing required fields
- `409` - Email already exists

---

## Products

### Create Product

```
POST /api/products
```

**Request:**
```json
{
  "sku": "SKU-001",
  "name": "Widget",
  "description": "A useful widget",
  "price": 29.99,
  "weight": 0.5,
  "category": "Electronics",
  "isActive": true
}
```

**Response (201):** Returns the created product object.

---

### List Products

```
GET /api/products
```

**Query Parameters:**
- `page`, `limit` - Pagination
- `q` - Search by name, sku, or description (full-text)
- `category` - Filter by category
- `isActive` - Filter by active status
- `price_gt`, `price_lt`, etc. - Filter by price

**Response (200):** Paginated product list.

---

### Update Product

```
PATCH /api/products/:id
```

**Request:** Partial product object with fields to update.

**Response (201):** Returns the updated product object.

---

## Bins

### Create Bin

```
POST /api/bins
```

**Request:**
```json
{
  "warehouseId": "clx...",
  "code": "A-01-001",
  "zone": "PICKING",
  "type": "SHELF",
  "isActive": true
}
```

| Field | Type | Required | Values |
|-------|------|----------|--------|
| warehouseId | string | Yes | Warehouse ID |
| code | string | Yes | Unique within warehouse |
| zone | string | No | `PICKING`, `BULK`, `RESERVE` (default: `PICKING`) |
| type | string | No | `SHELF`, `PALLET`, `FLOOR` (default: `SHELF`) |
| isActive | boolean | No | Default: `true` |

**Response (201):** Returns the created bin with warehouse details.

**Errors:**
- `400` - Missing required fields
- `400` - Warehouse not found
- `409` - Bin code already exists in this warehouse

---

### List Bins

```
GET /api/bins
```

**Query Parameters:**
- `page`, `limit` - Pagination
- `q` - Search by code
- `warehouseId` - Filter by warehouse
- `zone` - Filter by zone
- `type` - Filter by type
- `isActive` - Filter by active status

**Response (200):** Paginated bin list with warehouse details.

---

### Get Bin

```
GET /api/bins/:id
```

**Response (200):** Bin object with warehouse and inventory details.

**Errors:**
- `404` - Bin not found

---

### Update Bin

```
PATCH /api/bins/:id
```

**Request:**
```json
{
  "code": "A-01-002",
  "zone": "BULK",
  "type": "PALLET",
  "isActive": false
}
```

**Response (200):** Returns the updated bin.

**Errors:**
- `404` - Bin not found
- `409` - Bin code already exists in this warehouse

---

### Delete Bin

```
DELETE /api/bins/:id
```

**Response (204):** No content.

**Errors:**
- `404` - Bin not found

---

## Stock Adjustments

### Create Stock Adjustment

```
POST /api/stock-adjustments
```

**Request:**
```json
{
  "productId": "clx...",
  "binId": "clx...",
  "quantity": 10,
  "reason": "COUNT",
  "notes": "Cycle count adjustment",
  "createdById": "clx..."
}
```

| Field | Type | Required | Values |
|-------|------|----------|--------|
| productId | string | Yes | Product ID |
| binId | string | Yes | Bin ID |
| quantity | integer | Yes | Can be positive or negative |
| reason | string | Yes | `DAMAGE`, `LOSS`, `FOUND`, `CORRECTION`, `COUNT`, `OTHER` |
| notes | string | No | Additional notes |
| createdById | string | Yes | User ID who created |

**Response (201):** Returns the created adjustment.

**Errors:**
- `400` - Missing required fields
- `400` - Invalid productId, binId, or createdById

---

### List Stock Adjustments

```
GET /api/stock-adjustments
```

**Query Parameters:**
- `page`, `limit` - Pagination
- `q` - Search by referenceNo or notes
- `productId` - Filter by product
- `binId` - Filter by bin
- `status` - Filter by status (`PENDING`, `APPROVED`, `VOIDED`)
- `reason` - Filter by reason
- `createdById` - Filter by creator

**Response (200):** Paginated list with product, bin, warehouse, and user details.

---

### Get Stock Adjustment

```
GET /api/stock-adjustments/:id
```

**Response (200):** Full adjustment details.

**Errors:**
- `404` - Stock adjustment not found

---

### Update Stock Adjustment

```
PATCH /api/stock-adjustments/:id
```

**Request:**
```json
{
  "quantity": 15,
  "reason": "CORRECTION",
  "notes": "Updated notes"
}
```

**Response (200):** Returns the updated adjustment.

**Errors:**
- `404` - Stock adjustment not found
- `400` - Only pending adjustments can be updated

---

### Approve Stock Adjustment

```
POST /api/stock-adjustments/:id/approve
```

Approves a pending adjustment and applies it to inventory.

**Response (200):** Returns the approved adjustment.

**Errors:**
- `404` - Stock adjustment not found
- `400` - Only pending adjustments can be approved

---

### Void Stock Adjustment

```
POST /api/stock-adjustments/:id/void
```

**Request:**
```json
{
  "voidedById": "clx...",
  "voidReason": "Entered incorrectly"
}
```

**Response (200):** Returns the voided adjustment.

**Errors:**
- `400` - Missing voidedById or voidReason
- `404` - Stock adjustment not found
- `400` - Adjustment is already voided

---

### Delete Stock Adjustment

```
DELETE /api/stock-adjustments/:id
```

**Response (204):** No content.

**Errors:**
- `404` - Stock adjustment not found
- `400` - Only pending adjustments can be deleted

---

## Orders

### Create Order

```
POST /api/orders
```

**Request:**
```json
{
  "customerId": "clx...",
  "shippingAddressId": "clx...",
  "warehouseId": "clx...",
  "notes": "Please handle with care",
  "items": [
    {
      "productId": "clx...",
      "quantity": 2,
      "unitPrice": 29.99
    },
    {
      "productId": "clx...",
      "quantity": 1,
      "unitPrice": 49.99
    }
  ]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| customerId | string | Yes | Customer ID |
| shippingAddressId | string | Yes | Address ID |
| warehouseId | string | Yes | Fulfillment warehouse |
| notes | string | No | Order notes |
| items | array | Yes | At least one item |
| items[].productId | string | Yes | Product ID |
| items[].quantity | integer | Yes | Must be > 0 |
| items[].unitPrice | decimal | Yes | Unit price |

**Response (201):** Returns the created order with all relations.

**Errors:**
- `400` - Missing required fields
- `400` - Invalid item structure or quantity
- `400` - Insufficient stock:
  ```json
  {
    "error": "Insufficient stock for one or more items",
    "details": [
      {
        "productId": "clx...",
        "productName": "Widget",
        "requested": 10,
        "available": 5
      }
    ]
  }
  ```
- `400` - Invalid customerId, shippingAddressId, warehouseId, or productId

---

### List Orders

```
GET /api/orders
```

**Query Parameters:**
- `page`, `limit` - Pagination
- `q` - Search by orderNumber
- `customerId` - Filter by customer
- `warehouseId` - Filter by warehouse
- `status` - Filter by status

**Response (200):** Paginated order list with customer, warehouse, and items.

---

### Get Order

```
GET /api/orders/:id
```

**Response (200):** Full order details with all relations.

**Errors:**
- `404` - Order not found

---

### Update Order Status (Generic)

```
PATCH /api/orders/:id/status
```

**Request:**
```json
{
  "status": "PROCESSING"
}
```

**Valid statuses:** `PENDING`, `PROCESSING`, `PICKED`, `PACKED`, `SHIPPED`, `DELIVERED`, `CANCELLED`

**Response (200):** Returns the updated order.

**Errors:**
- `400` - Status is required
- `400` - Invalid status value (returns `validStatuses`)
- `400` - Invalid transition:
  ```json
  {
    "error": "Cannot transition from PENDING to SHIPPED",
    "currentStatus": "PENDING",
    "validNextStatuses": ["PROCESSING", "CANCELLED"]
  }
  ```
- `400` - Terminal status (DELIVERED or CANCELLED cannot transition)
- `404` - Order not found

---

### Process Order

```
POST /api/orders/:id/process
```

Transitions order from `PENDING` → `PROCESSING`.

**Response (200):** Returns the updated order.

---

### Pick Order

```
POST /api/orders/:id/pick
```

Transitions order from `PROCESSING` → `PICKED`.

**Side effects:**
- Sets `pickedAt` timestamp
- Deducts `totalOnHand` from inventory (items physically removed)

**Response (200):** Returns the updated order with `pickedAt` set.

---

### Pack Order

```
POST /api/orders/:id/pack
```

Transitions order from `PICKED` → `PACKED`.

**Side effects:**
- Sets `packedAt` timestamp

**Response (200):** Returns the updated order with `packedAt` set.

---

### Ship Order

```
POST /api/orders/:id/ship
```

Transitions order from `PACKED` → `SHIPPED`.

**Side effects:**
- Sets `shippedAt` timestamp

**Response (200):** Returns the updated order with `shippedAt` set.

---

### Deliver Order

```
POST /api/orders/:id/deliver
```

Transitions order from `SHIPPED` → `DELIVERED`.

**Side effects:**
- Sets `deliveredAt` timestamp
- Releases `totalAllocated` from inventory (order complete)

**Response (200):** Returns the updated order with `deliveredAt` set.

---

### Cancel Order

```
POST /api/orders/:id/cancel
```

Cancels an order (available from `PENDING`, `PROCESSING`, `PICKED`, or `PACKED`).

**Side effects depend on current status:**
- Before `PICKED`: Releases allocation only
- After `PICKED`: Releases allocation AND restores `totalOnHand`

**Response (200):** Returns the cancelled order.

**Errors:**
- `400` - Cannot cancel shipped or delivered orders
- `404` - Order not found

---

## Order Status State Machine

```
PENDING ──────► PROCESSING ──────► PICKED ──────► PACKED ──────► SHIPPED ──────► DELIVERED
   │                │                 │              │                              (terminal)
   │                │                 │              │
   ▼                ▼                 ▼              ▼
CANCELLED      CANCELLED         CANCELLED      CANCELLED
(terminal)     (terminal)        (terminal)     (terminal)
```

**Inventory Impact Summary:**

| Transition | totalAllocated | totalOnHand |
|------------|----------------|-------------|
| Create Order | +qty | - |
| → CANCELLED (before PICKED) | -qty | - |
| → PICKED | - | -qty |
| → CANCELLED (after PICKED) | -qty | +qty |
| → DELIVERED | -qty | - |

---

## TypeScript Types

For frontend TypeScript integration, key enums:

```typescript
type Role = 'ADMIN' | 'STAFF';

type BinZone = 'PICKING' | 'BULK' | 'RESERVE';

type BinType = 'SHELF' | 'PALLET' | 'FLOOR';

type AdjustmentReason = 'DAMAGE' | 'LOSS' | 'FOUND' | 'CORRECTION' | 'COUNT' | 'OTHER';

type AdjustmentStatus = 'PENDING' | 'APPROVED' | 'VOIDED';

type OrderStatus = 'PENDING' | 'PROCESSING' | 'PICKED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

type AddressType = 'SHIPPING' | 'BILLING';
```
