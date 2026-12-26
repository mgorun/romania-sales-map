"""MySQL connection and the queries used by the dashboard."""
import os

import mysql.connector
from dotenv import load_dotenv

load_dotenv()

DB_NAME = "romania_sales_map"


def connect(database=DB_NAME):
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=database,
    )


def run_select(sql, params=()):
    connection = connect()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(sql, params)
        return cursor.fetchall()
    finally:
        connection.close()


def get_counties():
    """Total sales and sales per 1,000 people for each county."""
    return run_select("""
        SELECT counties.code, counties.name, counties.population,
               COALESCE(SUM(orders.amount), 0) AS sales,
               COALESCE(SUM(orders.amount), 0) * 1000 / counties.population AS per1000
        FROM counties
        LEFT JOIN customers ON customers.county_code = counties.code
        LEFT JOIN orders ON orders.customer_id = customers.id
        GROUP BY counties.code, counties.name, counties.population
        ORDER BY sales DESC
    """)


def get_summary(county=None):
    """The four figures, for the whole country or for one county."""
    sql = """
        SELECT COALESCE(SUM(orders.amount), 0)    AS total_sales,
               COUNT(*)                           AS orders,
               COALESCE(AVG(orders.amount), 0)    AS average_order,
               COUNT(DISTINCT orders.customer_id) AS active_customers
        FROM orders
        JOIN customers ON customers.id = orders.customer_id
    """
    if county:
        return run_select(sql + " WHERE customers.county_code = %s", (county,))[0]
    return run_select(sql)[0]


def get_daily_sales(county=None):
    """Sales for each day of the month, for the whole country or for one county."""
    sql = """
        SELECT DAY(orders.order_date) AS day, SUM(orders.amount) AS sales
        FROM orders
        JOIN customers ON customers.id = orders.customer_id
    """
    group = " GROUP BY DAY(orders.order_date) ORDER BY day"
    if county:
        return run_select(sql + " WHERE customers.county_code = %s" + group, (county,))
    return run_select(sql + group)
