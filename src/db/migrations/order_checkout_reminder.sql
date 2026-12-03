-- ============================================
-- ABANDONED CHECKOUT REMINDER
-- Run this in Supabase SQL Editor BEFORE deploying the checkout-reminder code:
-- the app selects every orders column, so it fails until reminded_at exists.
-- Safe for the code that is live now (nullable column, nothing reads it yet).
-- ============================================

ALTER TABLE orders ADD COLUMN IF NOT EXISTS reminded_at timestamptz;

CREATE INDEX IF NOT EXISTS orders_status_created_at_idx ON orders (status, created_at);
