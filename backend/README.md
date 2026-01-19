# OMS Backend

Express.js backend with TypeScript, Prisma ORM, and PostgreSQL.

## Tech Stack

- Express.js with TypeScript
- Prisma ORM
- PostgreSQL
- Docker + docker-compose

## Getting Started

### Prerequisites

- Node.js 20+
- Docker and docker-compose (for containerized development)
- PostgreSQL (for local development without Docker)

### Environment Setup

```bash
cp .env.example .env
```

Edit `.env` as needed:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/oms_db?schema=public"
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

## Running the Application

### Option 1: Docker (Recommended)

Start both app and database:

```bash
docker-compose up
```

In detached mode:

```bash
docker-compose up -d
```

Rebuild after changes:

```bash
docker-compose up --build
```

### Option 2: Local Development

Start the database container:

```bash
docker-compose up db -d
```

Install dependencies and run migrations:

```bash
npm install
npm run prisma:migrate
```

Start the development server:

```bash
npm run dev
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Build TypeScript to JavaScript |
| `npm run start` | Run production build |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run migrations (development) |
| `npm run prisma:migrate:deploy` | Deploy migrations (production) |
| `npm run prisma:studio` | Open Prisma Studio GUI |

## API Endpoints

### Health Check

```
GET /health
```

Response:

```json
{
  "status": "ok",
  "timestamp": "2024-01-15T00:00:00.000Z"
}
```

### Users

#### Create User

```
POST /api/users
```

Request body:

```json
{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "securepassword",
  "role": "ADMIN"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | Yes | Unique email address |
| name | string | Yes | User's full name |
| password | string | Yes | Password (will be hashed) |
| role | string | No | `ADMIN` or `STAFF` (default: `STAFF`) |

Response (201):

```json
{
  "id": "clx...",
  "email": "user@example.com",
  "name": "John Doe",
  "role": "ADMIN",
  "createdAt": "2024-01-15T00:00:00.000Z",
  "updatedAt": "2024-01-15T00:00:00.000Z"
}
```

## Project Structure

```
/backend
├── src/
│   ├── controllers/    # Request handlers
│   ├── middleware/     # Express middleware
│   ├── routes/         # Route definitions
│   ├── services/       # Business logic
│   ├── utils/          # Utilities (Prisma client, etc.)
│   └── index.ts        # App entry point
├── prisma/
│   ├── migrations/     # Database migrations
│   └── schema.prisma   # Database schema
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## Database

### Prisma Commands

```bash
# Create a new migration
npm run prisma:migrate

# Apply migrations in production
npm run prisma:migrate:deploy

# Open Prisma Studio
npm run prisma:studio

# Reset database (development only)
npx prisma migrate reset
```

### Schema

The database includes the following models:

**User**
- `id` - Unique identifier (CUID)
- `email` - Unique email address
- `name` - User's name
- `password` - Hashed password
- `role` - ADMIN or STAFF
- `createdAt` - Creation timestamp
- `updatedAt` - Last update timestamp
