-- Synthetic test data for ShopDB.
-- Edge cases: a category without products (Spel), a customer without orders (Hugo),
-- a product never ordered (USB-hubb), a cancelled order, a price that changed after an order
-- (Tangentbord: ordered at 549.00, now 599.00), a product out of stock (Webbkamera).

INSERT INTO Customers (customer_id, full_name, email, city, created_at) VALUES
    (1, 'Alva Nyberg', 'alva@shop.test', 'Stockholm', '2026-06-01 10:00:00'),
    (2, 'Bilal Haddad', 'bilal@shop.test', 'Goteborg', '2026-07-12 18:30:00'),
    (3, 'Cornelia Ek', 'cornelia@shop.test', 'Malmo', '2026-08-03 09:15:00'),
    (4, 'Dennis Lo', 'dennis@shop.test', NULL, '2026-09-20 21:05:00'),
    (5, 'Hugo Sjoberg', 'hugo@shop.test', 'Uppsala', '2026-11-28 12:00:00');

INSERT INTO Categories (category_id, name) VALUES
    (1, 'Datorer'), (2, 'Tillbehor'), (3, 'Skarmar'), (4, 'Spel');

INSERT INTO Products (product_id, sku, name, category_id, price, stock, active) VALUES
    (1, 'LAP-001', 'Laptop 14 tum', 1, 8999.00, 5, 1),
    (2, 'LAP-002', 'Laptop 16 tum Pro', 1, 14999.00, 2, 1),
    (3, 'ACC-001', 'Tradlos mus', 2, 299.00, 40, 1),
    (4, 'ACC-002', 'Tangentbord', 2, 599.00, 25, 1),
    (5, 'ACC-003', 'Webbkamera HD', 2, 749.00, 0, 1),
    (6, 'MON-001', 'Skarm 24 tum', 3, 1899.00, 8, 1),
    (7, 'MON-002', 'Skarm 27 tum 4K', 3, 3999.00, 3, 1),
    (8, 'ACC-004', 'USB-hubb', 2, 199.00, 15, 1);

INSERT INTO Orders (order_id, customer_id, ordered_at, status) VALUES
    (1, 1, '2026-10-02 14:10:00', 'shipped'),
    (2, 2, '2026-10-18 20:45:00', 'shipped'),
    (3, 1, '2026-11-05 08:30:00', 'paid'),
    (4, 3, '2026-11-11 11:11:00', 'cancelled'),
    (5, 4, '2026-11-29 16:00:00', 'paid'),
    (6, 2, '2026-12-03 09:20:00', 'new');

INSERT INTO OrderItems (order_id, product_id, quantity, unit_price) VALUES
    (1, 1, 1, 8999.00), (1, 3, 1, 299.00),
    (2, 4, 2, 549.00), (2, 6, 1, 1899.00),
    (3, 7, 1, 3999.00), (3, 3, 2, 299.00),
    (4, 2, 1, 14999.00),
    (5, 6, 2, 1899.00), (5, 4, 1, 599.00),
    (6, 3, 3, 299.00);

INSERT INTO Reviews (review_id, product_id, customer_id, rating, comment, created_at) VALUES
    (1, 1, 1, 5, 'Snabb och tyst', '2026-10-10 19:00:00'),
    (2, 3, 1, 4, NULL, '2026-10-11 08:00:00'),
    (3, 4, 2, 3, 'Lite hogljudd', '2026-10-25 22:10:00'),
    (4, 6, 2, 5, 'Skarpa farger', '2026-10-26 10:30:00'),
    (5, 6, 4, 4, NULL, '2026-12-04 17:45:00');
