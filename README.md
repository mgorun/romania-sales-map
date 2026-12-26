# Romania Sales Map

A small sales dashboard: orders by customer county, for one month (November 2026).
Click a county to filter the four figures and the sales-by-day chart. Click it again to go back to the whole country.

Built with FastAPI, MySQL and plain JavaScript. All customers and orders are invented.

## Live demo

**[romania-sales-map.vercel.app](https://romania-sales-map.vercel.app)**

The live version runs on Vercel, with the data in TiDB Cloud, a MySQL-compatible database.

## Screenshots

All of Romania: key figures, sales by county and the top 10 counties.

![Dashboard overview with four key figures, a map of Romania colored by sales and the top 10 counties](screenshots/dashboard-overview.png)

Filtered by county: after a click on Cluj, the figures and the daily chart show only that county.

![Dashboard filtered by Cluj, with the county's figures and its sales by day](screenshots/dashboard-cluj.png)

## What it shows

- total sales, orders, average order and active customers
- a map of the counties, colored by total sales or by sales per 1,000 people
- the top 10 counties and the sales for each day

## Sales per 1,000 people

Big counties sell more partly because more people live there. To compare counties fairly, the map can also show sales relative to population:

**sales × 1,000 ÷ population**

| County | Sales (RON) | Population | Sales per 1,000 people |
|---|---|---|---|
| București | 141,670 | 1,716,983 | 82.5 RON |
| Cluj | 83,171 | 679,141 | 122.5 RON |

București sells more in total, but Cluj sells more for its population. The calculation is done in SQL, in `get_counties()` from `db.py`.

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

## Where the data comes from

- **Customers and orders:** invented for this project, with a Python script that used random values. No real people or sales. The files are in `data/`.
- **Population:** real, from the 2021 Romanian census, taken from [Wikipedia](https://en.wikipedia.org/wiki/Counties_of_Romania).
- **County borders:** real, from [geoBoundaries](https://www.geoboundaries.org) (ROU ADM1), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: coordinates rounded, county codes added.
