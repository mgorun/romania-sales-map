"""Creates the romania_sales_map database and imports the CSV files from data/.

Rows that are already in the database are skipped, so it is safe to run again.
"""
import csv
from pathlib import Path

import db


def read_csv(table):
    """All rows of data/<table>.csv, without the header."""
    with open(f"data/{table}.csv", encoding="utf-8", newline="") as file:
        rows = list(csv.reader(file))
    return rows[1:]


def main():
    connection = db.connect(database=None)
    cursor = connection.cursor()
    cursor.execute(f"CREATE DATABASE IF NOT EXISTS {db.DB_NAME} CHARACTER SET utf8mb4")
    cursor.execute(f"USE {db.DB_NAME}")

    for statement in Path("schema.sql").read_text().split(";"):
        if statement.strip():
            cursor.execute(statement)

    cursor.executemany("INSERT IGNORE INTO counties VALUES (%s, %s, %s)", read_csv("counties"))
    cursor.executemany("INSERT IGNORE INTO customers VALUES (%s, %s, %s)", read_csv("customers"))
    cursor.executemany("INSERT IGNORE INTO orders VALUES (%s, %s, %s, %s)", read_csv("orders"))
    connection.commit()

    for table in ("counties", "customers", "orders"):
        cursor.execute(f"SELECT COUNT(*) FROM {table}")
        print(f"{table}: {cursor.fetchone()[0]} rows")
    connection.close()


if __name__ == "__main__":
    main()
