CREATE TABLE IF NOT EXISTS counties (
    code       VARCHAR(2)  PRIMARY KEY,
    name       VARCHAR(50) NOT NULL,
    population INT         NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
    id          INT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    county_code VARCHAR(2)   NOT NULL,
    FOREIGN KEY (county_code) REFERENCES counties (code)
);

CREATE TABLE IF NOT EXISTS orders (
    id          INT PRIMARY KEY,
    customer_id INT           NOT NULL,
    order_date  DATE          NOT NULL,
    amount      DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers (id)
);
