package app;

import java.io.FileInputStream;
import java.io.IOException;
import java.sql.*;
import java.util.*;

/**
 * STARTER for your own assignment (Java + JDBC).
 * Requirements 11 (explicit SQL from a program) and 12 (parameters for user input).
 * Replace every TODO with your own tables. Run: java -cp "lib/*" src/main/java/app/App.java
 */
public class App {
    static final int PAGE_SIZE = 10;
    static final Map<String, String> SORT_COLUMNS = Map.of("name", "t.name", "created", "t.created_at"); // TODO allow-list

    static Connection connect() throws IOException, SQLException {
        Properties cfg = new Properties();
        try (FileInputStream in = new FileInputStream("config.properties")) { cfg.load(in); }   // not in git
        String url = "jdbc:mysql://" + cfg.getProperty("host") + ":" + cfg.getProperty("port") + "/"
                + cfg.getProperty("database") + "?allowPublicKeyRetrieval=true&useSSL=false";
        return DriverManager.getConnection(url, cfg.getProperty("user"), cfg.getProperty("password"));
    }

    /** Requirement 7: search with LIKE, sorting from an allow-list, pagination. */
    static void search(Connection conn, String term, String sort, int page) throws SQLException {
        String col = SORT_COLUMNS.get(sort);
        if (col == null) throw new IllegalArgumentException("invalid sort option");
        String sql = "SELECT t.id, t.name FROM YourTable AS t WHERE t.name LIKE ? "   // TODO
                   + "ORDER BY " + col + " ASC, t.id ASC LIMIT ? OFFSET ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, "%" + term + "%");
            ps.setInt(2, PAGE_SIZE);
            ps.setInt(3, (page - 1) * PAGE_SIZE);
            print(ps.executeQuery());
        }
    }

    /** Requirement 6 + 12: several writes as ONE transaction. */
    static void createSomething(Connection conn, String name) throws SQLException {
        conn.setAutoCommit(false);
        try (PreparedStatement ps = conn.prepareStatement("INSERT INTO YourTable (name) VALUES (?)")) {   // TODO
            ps.setString(1, name);
            ps.executeUpdate();
            // TODO: more statements that must succeed together
            conn.commit();
        } catch (SQLException e) {
            conn.rollback();
            if (e.getErrorCode() == 1062) System.out.println("Already exists.");
            else if (e.getErrorCode() == 1452) System.out.println("Refers to something that doesn't exist.");
            else throw e;
        } finally {
            conn.setAutoCommit(true);
        }
    }

    static void print(ResultSet rs) throws SQLException {
        ResultSetMetaData md = rs.getMetaData();
        for (int i = 1; i <= md.getColumnCount(); i++) System.out.printf("%-20s", md.getColumnLabel(i));
        System.out.println();
        while (rs.next()) {
            for (int i = 1; i <= md.getColumnCount(); i++) System.out.printf("%-20s", rs.getString(i));
            System.out.println();
        }
        rs.close();
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        try (Connection conn = connect()) {
            while (true) {
                System.out.print("\n1) Search  2) Create  0) Quit\n> ");
                switch (in.nextLine().trim()) {
                    case "1" -> { System.out.print("Search: "); search(conn, in.nextLine(), "name", 1); }
                    case "2" -> { System.out.print("Name: "); createSomething(conn, in.nextLine().trim()); }
                    case "0" -> { return; }
                    default -> System.out.println("?");
                }
            }
        } catch (IOException e) {
            System.out.println("Copy config.example.properties to config.properties first.");
        } catch (SQLException e) {
            System.out.println("Database error " + e.getErrorCode() + ": " + e.getMessage());
        }
    }
}
