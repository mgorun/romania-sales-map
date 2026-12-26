"""Romania Sales Map: a small FastAPI dashboard."""
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

import db

app = FastAPI(title="Romania Sales Map")
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
def home():
    return FileResponse("static/index.html")


@app.get("/api/counties")
def counties():
    return db.get_counties()


@app.get("/api/summary")
def summary(county: str | None = None):
    return db.get_summary(county)


@app.get("/api/daily")
def daily(county: str | None = None):
    return db.get_daily_sales(county)
