# Tixly - Concert Ticket Booking System
A full-stack concert ticket booking application that allows users to browse ticket categories, check availability, add tickets to a cart, and complete bookings using a simulated payment process.

## Technology Stack

### Frontend
- **Next.js**
- **React + TypeScript** 
- **Tailwind CSS**
- **Zustand**
- **TanStack Query**

### Backend
- **Node.js**
- **Express.js** 
- **TypeScript** 
- **PostgreSQL**
- **node-postgres (pg)** 

### Testing
- **Vitest** – Backend test runner.
- **Supertest** – HTTP API integration testing.

### Architecture
- RESTful API architecture.
- Service-based business logic separation.
- PostgreSQL transactions for booking operations.
- Database row-level locking to prevent overselling.
- Idempotency keys to prevent duplicate bookings.

---

## Prerequisites
- [Node.js](https://nodejs.org/) (LTS recommended).
- npm (included with Node.js).
- [PostgreSQL](https://www.postgresql.org/).
- Git.

****

## Getting Started

### 1. Create the PostgreSQL database

Create a database named `ticket_booking`:

```sql
CREATE DATABASE ticket_booking;
```

### 2. Initialize the database schema

From the backend project directory, execute the schema file:

```bash
psql "postgresql://postgres:<password>@localhost:5432/ticket_booking" -f database/schema.sql
```

Replace `<password>` with your PostgreSQL password.

### 3. Configure environment variables

Create a `.env` file inside the `ticket-booking-be` directory:

```env
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/ticket_booking
PORT=4000
```

Replace `<password>` with your PostgreSQL password.

### 4. Install dependencies

Install backend dependencies:

```bash
cd ticket-booking-be
npm install
```

Install frontend dependencies in a separate terminal:

```bash
cd ticket-booking-fe
npm install
```

### 5. Start the backend

From the `ticket-booking-be` directory, run:

```bash
npm run dev
```

The backend API will run at `http://localhost:4000`.

### 6. Start the frontend

From the `ticket-booking-fe` directory, run:

```bash
npm run dev
```

The frontend will be available at:

http://localhost:3000

## Features

### Ticket Browsing
- View available ticket categories: VIP, Front Row, and General Admission.
- View ticket prices and remaining availability.

### Shopping Cart
- Add tickets from different categories to the cart.
- Adjust ticket quantities or remove items.
- View the order subtotal and total amount.

### Booking and Checkout
- Review selected tickets before confirming a booking.
- Simulated payment processing.
- Display booking confirmation after successful payment.
- Preserve cart contents when a booking fails.

### Booking Reliability
- Prevent ticket overselling through PostgreSQL transactions and row-level locking.
- Use idempotency keys to prevent duplicate bookings when requests are retried.
- Validate ticket quantities and availability on the backend.
- Calculate booking totals using database prices rather than trusting client-submitted prices.
- Roll back inventory reservations when payment processing fails.

## API Documentation

Base URL: `http://localhost:4000/api`

### Tickets

| Method | Endpoint | Description |
|---|---|---|
| GET | `/tickets` | Retrieve all ticket categories and their availability. |
| GET | `/tickets/:tier` | Retrieve ticket information for a specific category. |

### Bookings

| Method | Endpoint | Description |
|---|---|---|
| POST | `/bookings` | Create a ticket booking. |

### Create Booking

**Endpoint:** `POST /api/bookings`

Request body:

```json
{
  "userId": "user-uuid",
  "idempotencyKey": "unique-request-key",
  "items": [
    {
      "tier": "VIP",
      "quantity": 2
    },
    {
      "tier": "GA",
      "quantity": 3
    }
  ],
  "paymentResult": "SUCCESS"
}
```

`paymentResult` supports:
- `SUCCESS` – Simulates a successful payment.
- `FAILURE` – Simulates a failed payment.

Successful response (`201 Created`):

```json
{
  "success": true,
  "message": "Booking successful",
  "data": {
    "id": "booking-uuid",
    "userId": "user-uuid",
    "totalAmount": 230,
    "status": "CONFIRMED",
    "items": [
      {
        "tier": "VIP",
        "quantity": 2,
        "unitPrice": 100
      },
      {
        "tier": "GA",
        "quantity": 3,
        "unitPrice": 10
      }
    ],
    "createdAt": "2026-12-11T12:00:00.000Z"
  }
}
```

**Notes:**
- Booking totals are calculated using prices stored in the database.
- Ticket availability is validated before booking confirmation.
- Repeated requests with the same idempotency key return the existing booking when the request details match.
- Failed payment processing rolls back the booking transaction and inventory changes.

## Architecture and Design Decisions

### Backend Architecture

The backend follows a layered architecture with a clear separation of responsibilities:
- **Routes:** Define API endpoints and map incoming requests to controllers.
- **Controllers:** Handle HTTP requests and responses, forwarding business operations to services.
- **Services:** Contain the core business logic, including booking validation, inventory reservation, and payment processing.
- **Database:** PostgreSQL stores ticket inventory, bookings, and booking items.

This separation keeps the application organized, maintainable, and easier to test.

### Database and Booking Strategy

PostgreSQL was chosen because booking operations require reliable transactions and consistency.

The following strategies are used:
- **Transactions:** Booking creation and inventory updates are executed within a single database transaction. Either all operations succeed or all changes are rolled back.
- **Row-level locking:** `SELECT ... FOR UPDATE` locks the selected inventory rows during booking, preventing concurrent transactions from reserving the same available tickets.
- **Conditional inventory updates:** Available quantities are decremented only when sufficient inventory remains.
- **Idempotency:** Each booking request includes a unique idempotency key. Repeated requests with the same key and matching booking details return the existing booking instead of creating another one.

### Frontend Architecture
The frontend uses Next.js with a component-based structure.
- **Zustand:** Manages shopping cart state and persists cart contents across page reloads.
- **TanStack Query:** Handles API requests, server state, caching, and inventory refreshes after successful bookings.
- **Component separation:** Ticket listings, ticket cards, cart functionality, and checkout are maintained as separate components.

## Trade-offs and Technical Decisions

### 1. Raw SQL vs ORM

Used PostgreSQL with the `pg` library and raw SQL queries instead of an ORM.

**Reasoning:**
- Provides direct control over SQL queries and database transactions.
- Makes row-level locking and inventory updates explicit.
- Avoids introducing additional abstraction for a relatively small data model.
- Keeps database operations straightforward and easier to inspect.

**Trade-off:** Requires manually maintaining SQL queries, row mappings, and database types instead of relying on ORM-generated abstractions.

### 2. PostgreSQL Transactions vs Redis Inventory Management
Used PostgreSQL transactions and row-level locking to manage ticket inventory.

**Reasoning:**
- PostgreSQL provides the transactional guarantees required for reliable booking operations.
- `SELECT ... FOR UPDATE` prevents concurrent transactions from reserving the same inventory.
- Keeps inventory and booking records consistent within a single database transaction.
- Avoids introducing Redis and additional infrastructure for the current application scope.

**Trade-off:** Under very high booking contention, locking inventory rows can increase transaction wait times and reduce throughput. A more advanced inventory reservation strategy may be required as the system scales.

### 3. Zustand vs Complex State Management
Used Zustand for shopping cart state management.

**Reasoning:**
- Lightweight and easy to integrate with React components.
- Avoids unnecessary boilerplate.
- Supports persistent cart state across page reloads.
- Suitable for managing the relatively small amount of client-side state required by the application.

**Trade-off:** Zustand is responsible for client-side cart state only. Inventory availability and booking validation remain the responsibility of the backend.

### 4. Monolithic Backend vs Microservices

Used a single Express.js backend with separated routes, controllers, and services.

**Reasoning:**
- Keeps the application straightforward to develop, deploy, and maintain.
- Avoids unnecessary network communication between services.
- Allows booking and inventory operations to share a single database transaction.
- Provides sufficient separation of responsibilities without introducing distributed system complexity.

**Trade-off:** As the application grows, individual components may need to be extracted into independent services based on scaling requirements.

### 5. TanStack Query vs Manual API State Management

Used TanStack Query for server-side data fetching and caching.

**Reasoning:**
- Handles loading, success, and error states.
- Provides caching and query invalidation.
- Simplifies synchronization between the frontend and backend.

**Trade-off:** Introduces an additional dependency and requires appropriate cache invalidation to keep displayed inventory up to date.

## Scalability, Availability and Reliability

The current implementation focuses on correctness and transactional consistency. To support approximately 1 million daily active users, 50,000 concurrent users, and a target availability of 99.99%, the system would require additional infrastructure and architectural improvements.

### 1. Horizontal Application Scaling

- Deploy multiple stateless backend instances behind a load balancer.
- Distribute incoming requests across instances to handle increased traffic.
- Use containerization and orchestration platforms such as Docker and Kubernetes to simplify deployment, scaling, and recovery.
- Keep application instances stateless.

### 2. Database Scalability

- Use connection pooling to manage database connections efficiently.
- Add indexes to frequently queried columns.
- Monitor slow queries and optimize database access patterns.
- Partition large booking-related tables when data volume justifies it.

### 3. Caching

Introduce Redis as a caching layer for frequently accessed data, such as ticket listings and event information.
- Reduce repeated database queries for read-heavy endpoints.
- Use appropriate cache expiration and invalidation strategies.
- Invalidate or refresh inventory caches after successful bookings.
- Avoid relying on cached inventory values when confirming bookings. Final availability must always be validated against the database.

### 4. Handling High-Concurrency

The current implementation uses PostgreSQL transactions and row-level locking to prevent overselling. At higher traffic levels, additional improvements could include:

- Applying rate limiting to protect api endpoints.
- Keep database transactions short to minimize lock contention.
- Introduce a queue-based booking workflow when booking demand exceeds the database's immediate processing capacity.
- Maintain idempotency across retries and asynchronous processing.
- The database would remain responsible for enforcing inventory consistency, even when additional caching or queuing infrastructure is introduced.

### 5. High Availability and Fault Tolerance

To target 99.99% availability:
- Deploy application instances across multiple availability zones.
- Use health checks and automated instance replacement.
- Configure PostgreSQL high availability with replication and automated failover.
- Maintain regular database backups.
- Use monitoring and alerting to detect application errors, database bottlenecks, and infrastructure failures.
- Establish disaster recovery procedures, including backups and recovery objectives.

### 6. Monitoring and Performance

To maintain the target booking API p95 latency below 500 ms:
- Monitor API response times, throughput, error rates, and database query performance.
- Identify bottlenecks across application and database operations.
- Establish load-testing scenarios that simulate concurrent browsing and booking traffic.
- Optimize slow queries and minimize unnecessary database operations.
- Track booking failures, inventory contention, and transaction rollback rates.
- Performance targets would need to be validated through load testing under realistic traffic conditions.

### Summary
The current application establishes a foundation for reliable ticket booking through database transactions, row-level locking, and idempotency. At larger scale, horizontal application scaling, caching, database high availability, monitoring, and asynchronous processing could be introduced to improve throughput, availability, and fault tolerance while preserving transactional consistency.
