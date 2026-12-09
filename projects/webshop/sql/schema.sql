-- ShopDB – guided project 2 (Java + JDBC)
-- A small web shop. Key ideas: price snapshot in OrderItems, stock that can never go negative,
-- an order placed in ONE transaction, and a review rule "one review per customer and product".
-- 1:N  Categories -> Products, Customers -> Orders, Orders -> OrderItems
-- M:N  Orders <-> Products (OrderItems, with quantity + unit_price)
-- M:N  Customers <-> Products (Reviews, with rating)

CREATE TABLE Customers (
    customer_id INT NOT NULL AUTO_INCREMENT,
    full_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    city        VARCHAR(60) NULL,
    created_at  DATETIME NOT NULL,
    PRIMARY KEY (customer_id),
    CONSTRAINT uq_customers_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE Categories (
    category_id INT NOT NULL AUTO_INCREMENT,
    name        VARCHAR(60) NOT NULL,
    PRIMARY KEY (category_id),
    CONSTRAINT uq_categories_name UNIQUE (name)
) ENGINE=InnoDB;

CREATE TABLE Products (
    product_id  INT NOT NULL AUTO_INCREMENT,
    sku         VARCHAR(20) NOT NULL,
    name        VARCHAR(120) NOT NULL,
    category_id INT NOT NULL,
    price       DECIMAL(10,2) NOT NULL,           -- money: DECIMAL, never FLOAT
    stock       INT NOT NULL DEFAULT 0,
    active      TINYINT NOT NULL DEFAULT 1,       -- hide instead of DELETE (orders refer to it)
    PRIMARY KEY (product_id),
    CONSTRAINT uq_products_sku UNIQUE (sku),
    CONSTRAINT chk_products_price CHECK (price >= 0),
    CONSTRAINT chk_products_stock CHECK (stock >= 0),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id)
        REFERENCES Categories(category_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Orders (
    order_id    INT NOT NULL AUTO_INCREMENT,
    customer_id INT NOT NULL,
    ordered_at  DATETIME NOT NULL,
    status      VARCHAR(10) NOT NULL DEFAULT 'new',
    PRIMARY KEY (order_id),
    CONSTRAINT chk_orders_status CHECK (status IN ('new', 'paid', 'shipped', 'cancelled')),
    CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id)
        REFERENCES Customers(customer_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE OrderItems (
    order_id   INT NOT NULL,
    product_id INT NOT NULL,
    quantity   INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,            -- price WHEN ordered; Products.price may change later
    PRIMARY KEY (order_id, product_id),
    CONSTRAINT chk_items_quantity CHECK (quantity > 0),
    CONSTRAINT fk_items_order FOREIGN KEY (order_id)
        REFERENCES Orders(order_id) ON DELETE CASCADE,
    CONSTRAINT fk_items_product FOREIGN KEY (product_id)
        REFERENCES Products(product_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Reviews (
    review_id   INT NOT NULL AUTO_INCREMENT,
    product_id  INT NOT NULL,
    customer_id INT NOT NULL,
    rating      TINYINT NOT NULL,
    comment     VARCHAR(500) NULL,
    created_at  DATETIME NOT NULL,
    PRIMARY KEY (review_id),
    CONSTRAINT uq_reviews_once UNIQUE (product_id, customer_id),
    CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT fk_reviews_product FOREIGN KEY (product_id)
        REFERENCES Products(product_id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_customer FOREIGN KEY (customer_id)
        REFERENCES Customers(customer_id) ON DELETE CASCADE
) ENGINE=InnoDB;
