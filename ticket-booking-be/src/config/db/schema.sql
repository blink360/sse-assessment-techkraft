-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Ticket inventory
CREATE TABLE IF NOT EXISTS ticket_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tier VARCHAR(30) NOT NULL UNIQUE
        CHECK (tier IN ('VIP', 'FRONT_ROW', 'GA')),
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    total_quantity INTEGER NOT NULL CHECK (total_quantity >= 0),
    available_quantity INTEGER NOT NULL
        CHECK (
            available_quantity >= 0
            AND available_quantity <= total_quantity
        ),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bookings
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(100) NOT NULL,
    idempotency_key VARCHAR(255) NOT NULL UNIQUE,
    total_amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(30) NOT NULL
        CHECK (status IN ('CONFIRMED')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual ticket items belonging to a booking
CREATE TABLE IF NOT EXISTS booking_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL
        REFERENCES bookings(id) ON DELETE CASCADE,
    inventory_id UUID NOT NULL
        REFERENCES ticket_inventory(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_booking_items_booking
    ON booking_items(booking_id);

CREATE INDEX IF NOT EXISTS idx_bookings_user
    ON bookings(user_id);

-- Initial ticket inventory
INSERT INTO ticket_inventory
    (tier, price, total_quantity, available_quantity)
VALUES
    ('VIP', 100.00, 100, 100),
    ('FRONT_ROW', 50.00, 200, 200),
    ('GA', 10.00, 1000, 1000)
ON CONFLICT (tier) DO NOTHING;