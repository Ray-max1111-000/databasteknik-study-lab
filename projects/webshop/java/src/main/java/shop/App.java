package shop;

import java.io.FileInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.*;
import java.util.*;

/**
 * ShopDB console program (guided project 2) — Java + JDBC.
 *
 * Requirements: 11 (connect and run explicit SQL), 12 (PreparedStatement parameters),
 * plus placing an order as ONE transaction with a stock check (deep-dive step 9).
 *
 * Run without Maven (Java 11+ single-file launch):
 *   java -cp "lib/*" src/main/java/shop/App.java
 */
public class App {

    private static final int PAGE_SIZE = 3;

    static Connection connect() throws IOException, SQLException {
        Properties cfg = new Properties();
        try (FileInputStream in = new FileInputStream("config.properties")) {   // not in git
            cfg.load(in);
        }
        String url = "jdbc:mysql://" + cfg.getProperty("host") + ":" + cfg.getProperty("port") + "/"
                + cfg.getProperty("database") + "?allowPublicKeyRetrieval=true&useSSL=false";
        return DriverManager.getConnection(url, cfg.getProperty("user"), cfg.getProperty("password"));
    }

    // ------------------------------------------------------------ READ (requirements 7, 8, 9)
    static void searchProducts(Connection conn, String term, BigDecimal min, BigDecimal max, int page) throws SQLException {
        String sql = """
                SELECT p.product_id, p.name, c.name AS category, p.price, p.stock
                FROM Products AS p
                INNER JOIN Categories AS c ON c.category_id = p.category_id
                WHERE p.active = 1 AND p.name LIKE ? AND p.price BETWEEN ? AND ?
                ORDER BY p.price ASC, p.product_id ASC
                LIMIT ? OFFSET ?""";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, "%" + term + "%");      // the user's text is a VALUE, never SQL
            ps.setBigDecimal(2, min);
            ps.setBigDecimal(3, max);
            ps.setInt(4, PAGE_SIZE);
            ps.setInt(5, (page - 1) * PAGE_SIZE);
            print(ps.executeQuery());
        }
    }

    static void showOrder(Connection conn, int orderId) throws SQLException {
        try (PreparedStatement head = conn.prepareStatement(
                "SELECT v.order_id, v.customer_name, v.status, v.item_count, v.order_total FROM v_OrderTotals AS v WHERE v.order_id = ?");
             PreparedStatement lines = conn.prepareStatement("""
                SELECT p.name, oi.quantity, oi.unit_price, oi.quantity * oi.unit_price AS line_total
                FROM OrderItems AS oi INNER JOIN Products AS p ON p.product_id = oi.product_id
                WHERE oi.order_id = ? ORDER BY p.name""")) {
            head.setInt(1, orderId);
            print(head.executeQuery());
            lines.setInt(1, orderId);
            print(lines.executeQuery());
        }
    }

    static void revenuePerCategory(Connection conn) throws SQLException {
        String sql = """
                SELECT cat.name,
                       COALESCE(SUM(CASE WHEN o.order_id IS NOT NULL THEN oi.quantity * oi.unit_price END), 0) AS revenue
                FROM Categories AS cat
                LEFT JOIN Products AS p ON p.category_id = cat.category_id
                LEFT JOIN OrderItems AS oi ON oi.product_id = p.product_id
                LEFT JOIN Orders AS o ON o.order_id = oi.order_id AND o.status <> 'cancelled'
                GROUP BY cat.category_id, cat.name
                ORDER BY revenue DESC, cat.name""";
        try (Statement st = conn.createStatement()) {   // no user input -> a plain Statement is fine
            print(st.executeQuery(sql));
        }
    }

    // ------------------------------------------------------------ WRITE in ONE transaction
    /** Places an order. Either everything is saved (order + all lines + stock) or nothing. */
    static int placeOrder(Connection conn, int customerId, Map<Integer, Integer> items) throws SQLException {
        boolean oldAutoCommit = conn.getAutoCommit();
        conn.setAutoCommit(false);                                  // START TRANSACTION
        try (PreparedStatement insOrder = conn.prepareStatement(
                     "INSERT INTO Orders (customer_id, ordered_at, status) VALUES (?, NOW(), 'new')",
                     Statement.RETURN_GENERATED_KEYS);
             PreparedStatement takeStock = conn.prepareStatement(
                     "UPDATE Products SET stock = stock - ? WHERE product_id = ? AND active = 1 AND stock >= ?");
             PreparedStatement insItem = conn.prepareStatement("""
                     INSERT INTO OrderItems (order_id, product_id, quantity, unit_price)
                     SELECT ?, p.product_id, ?, p.price FROM Products AS p WHERE p.product_id = ?""")) {

            insOrder.setInt(1, customerId);
            insOrder.executeUpdate();
            int orderId;
            try (ResultSet keys = insOrder.getGeneratedKeys()) {
                keys.next();
                orderId = keys.getInt(1);                           // the AUTO_INCREMENT id of THIS insert
            }
            for (Map.Entry<Integer, Integer> e : items.entrySet()) {
                int productId = e.getKey(), qty = e.getValue();
                takeStock.setInt(1, qty);
                takeStock.setInt(2, productId);
                takeStock.setInt(3, qty);
                if (takeStock.executeUpdate() != 1) {               // 0 rows: not enough stock / inactive / unknown
                    throw new SQLException("Not enough stock for product " + productId, "45000");   // 45000 = user-defined error
                }
                insItem.setInt(1, orderId);
                insItem.setInt(2, qty);
                insItem.setInt(3, productId);
                insItem.executeUpdate();                            // price snapshot copied from Products
            }
            conn.commit();                                          // all or nothing
            return orderId;
        } catch (SQLException ex) {
            conn.rollback();                                        // the order header disappears too
            throw ex;
        } finally {
            conn.setAutoCommit(oldAutoCommit);
        }
    }

    // ------------------------------------------------------------ console UI
    static void print(ResultSet rs) throws SQLException {
        ResultSetMetaData md = rs.getMetaData();
        int n = md.getColumnCount();
        StringBuilder head = new StringBuilder("  ");
        for (int i = 1; i <= n; i++) head.append(String.format("%-22s", md.getColumnLabel(i)));
        System.out.println(head);
        int rows = 0;
        while (rs.next()) {
            StringBuilder line = new StringBuilder("  ");
            for (int i = 1; i <= n; i++) line.append(String.format("%-22s", rs.getString(i)));
            System.out.println(line);
            rows++;
        }
        if (rows == 0) System.out.println("  (no rows)");
        rs.close();
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        try (Connection conn = connect()) {                         // closed automatically, also on errors
            while (true) {
                System.out.print("""

                        === ShopDB ===
                        1) Search products   2) Show order   3) Place order
                        4) Revenue per category                0) Quit
                        > """);
                String c = in.nextLine().trim();
                try {
                    switch (c) {
                        case "1" -> {
                            System.out.print("Name contains: ");
                            String term = in.nextLine();
                            System.out.print("Min price: ");
                            BigDecimal min = new BigDecimal(in.nextLine().trim());
                            System.out.print("Max price: ");
                            BigDecimal max = new BigDecimal(in.nextLine().trim());
                            for (int page = 1; ; page++) {
                                searchProducts(conn, term, min, max, page);
                                System.out.print("Page " + page + ". [n]ext or Enter: ");
                                if (!in.nextLine().equalsIgnoreCase("n")) break;
                            }
                        }
                        case "2" -> {
                            System.out.print("order_id: ");
                            showOrder(conn, Integer.parseInt(in.nextLine().trim()));
                        }
                        case "3" -> {
                            System.out.print("customer_id (e.g. 5): ");
                            int customerId = Integer.parseInt(in.nextLine().trim());
                            System.out.print("items as product:qty,product:qty (e.g. 3:1,8:1): ");
                            Map<Integer, Integer> items = new LinkedHashMap<>();
                            for (String part : in.nextLine().split(",")) {
                                String[] kv = part.trim().split(":");
                                items.put(Integer.parseInt(kv[0]), Integer.parseInt(kv[1]));
                            }
                            int orderId = placeOrder(conn, customerId, items);
                            System.out.println("✓ Order " + orderId + " placed.");
                            showOrder(conn, orderId);
                        }
                        case "4" -> revenuePerCategory(conn);
                        case "0" -> { return; }
                        default -> System.out.println("?");
                    }
                } catch (NumberFormatException e) {
                    System.out.println("! Please type a number.");
                } catch (SQLException e) {
                    System.out.println("! " + e.getMessage() + " (SQL state " + e.getSQLState() + ") — rolled back.");
                }
            }
        } catch (IOException e) {
            System.out.println("Missing config.properties — copy config.example.properties first.");
        } catch (SQLException e) {
            System.out.println("Could not connect: " + e.getMessage() + " — is the Docker lab running?");
        }
    }
}
