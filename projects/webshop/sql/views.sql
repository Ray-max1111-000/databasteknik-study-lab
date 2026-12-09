-- View used by the Java program (same as guided step 8).
CREATE OR REPLACE VIEW v_OrderTotals AS
SELECT o.order_id, c.full_name AS customer_name, o.ordered_at, o.status,
       SUM(oi.quantity) AS item_count,
       SUM(oi.quantity * oi.unit_price) AS order_total
FROM Orders AS o
INNER JOIN Customers AS c ON c.customer_id = o.customer_id
INNER JOIN OrderItems AS oi ON oi.order_id = o.order_id
GROUP BY o.order_id, c.full_name, o.ordered_at, o.status;
