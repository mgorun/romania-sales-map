# Romania Sales Map

A small sales dashboard: orders by customer county, for one month (November 2026).
Click a county to filter the four figures and the sales-by-day chart. Click it again to go back to the whole country.

Built with FastAPI, MySQL and plain JavaScript. All customers and orders are invented.

The page shows:

- total sales, orders, average order and active customers
- a map of the counties, colored by total sales or by sales per 1,000 people
- the top 10 counties and the sales for each day

## Run it

You need Python 3.10+ and a local MySQL server.

1. Create the environment and install the packages:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. Copy the settings file with `cp .env.example .env`, then fill in your MySQL user and password.
3. Import the data: `python import_data.py`. It imports the CSV files into a new database, `romania_sales_map`, and does not touch any other.
4. Start the app: `uvicorn main:app --reload`
5. Open http://127.0.0.1:8000

## Files

- `schema.sql`: the three tables (`counties`, `customers`, `orders`)
- `data/`: the invented data as CSV, one file per table
- `import_data.py`: creates the database and imports the CSV files
- `db.py`: all the SQL queries
- `main.py`: the FastAPI app
- `static/`: the page

## Sources

- Customers and orders: invented, no real people or sales
- County borders: [geoBoundaries](https://www.geoboundaries.org) (ROU ADM1), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: coordinates rounded, county codes added
- Population: 2021 census, from [Wikipedia](https://en.wikipedia.org/wiki/Counties_of_Romania)
