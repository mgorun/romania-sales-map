const COLORS = ["#cde3ff", "#9dc7fa", "#69aaf3", "#328bee", "#1a64be", "#0c3c7c"];

// the two ways to color the map; limits separate the six colors
const METRICS = {
  sales: { unit: "Sales, RON", limits: [15000, 20000, 30000, 40000, 60000] },
  per1000: { unit: "Sales per 1,000 people, RON", limits: [45, 55, 65, 75, 100] },
};

let counties = [];
let borders = null;
let metric = "sales";
let selected = null; // code of the clicked county, or null for all Romania

const $ = (id) => document.getElementById(id);
const whole = (n) => Math.round(n).toLocaleString("en-US");
const short = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + "k" : whole(n));
const valueOf = (county) => county[metric];
const label = (n) => (metric === "sales" ? short(n) : n.toFixed(1));

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return response.json();
}

function colorIndex(value) {
  return METRICS[metric].limits.filter((limit) => value >= limit).length;
}

function selectCounty(code) {
  selected = selected === code ? null : code; // a second click clears the filter
  drawCounties();
  loadFigures().catch(showError);
}

/* ---------- small helpers for the page ---------- */

function add(parent, tag, attributes = {}, text = "") {
  const svg = parent.namespaceURI.includes("svg");
  const element = svg ? document.createElementNS(parent.namespaceURI, tag) : document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.textContent = text;
  parent.append(element);
  return element;
}

function addTooltip(element, value, name) {
  const show = (x, y) => {
    const tooltip = $("tooltip");
    tooltip.children[0].textContent = value;
    tooltip.children[1].textContent = name;
    tooltip.hidden = false;
    tooltip.style.left = Math.min(x + 12, innerWidth - tooltip.offsetWidth - 8) + "px";
    tooltip.style.top = Math.max(y - tooltip.offsetHeight - 10, 8) + "px";
  };
  const hide = () => ($("tooltip").hidden = true);
  element.addEventListener("pointermove", (event) => show(event.clientX, event.clientY));
  element.addEventListener("pointerleave", hide);
  element.addEventListener("focus", () => {
    const box = element.getBoundingClientRect();
    show(box.x + box.width / 2, box.y + box.height / 2);
  });
  element.addEventListener("blur", hide);
}

/* ---------- map ---------- */

// longitude and latitude to a point on the 1000 x 730 drawing
function project([longitude, latitude]) {
  return [10 + (longitude - 20.24) * 103, 10 + (48.29 - latitude) * 148];
}

// each county is a list of polygons, and each polygon a list of rings
function polygonsOf(geometry) {
  return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
}

function pathOf(geometry) {
  const rings = polygonsOf(geometry).flat();
  return rings.map((ring) => "M" + ring.map((p) => project(p).map((n) => n.toFixed(1)).join(",")).join("L") + "Z").join("");
}

// center of the largest ring, used to place the county code
function centerOf(geometry) {
  let best = { area: 0 };
  for (const [ring] of polygonsOf(geometry)) {
    let area = 0, x = 0, y = 0;
    const points = ring.map(project);
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i], [x2, y2] = points[i + 1];
      const cross = x1 * y2 - x2 * y1;
      area += cross; x += (x1 + x2) * cross; y += (y1 + y2) * cross;
    }
    if (Math.abs(area) > Math.abs(best.area)) best = { area, x: x / (3 * area), y: y / (3 * area) };
  }
  return [best.x, best.y];
}

function drawMap() {
  const map = $("map");
  map.replaceChildren();
  const byCode = Object.fromEntries(counties.map((county) => [county.code, county]));

  // București is drawn last because Ilfov surrounds it
  const shapes = [...borders.features].sort((a, b) => (a.properties.code === "B") - (b.properties.code === "B"));
  for (const { properties, geometry } of shapes) {
    const county = byCode[properties.code];
    const path = add(map, "path", {
      d: pathOf(geometry), fill: COLORS[colorIndex(valueOf(county))], tabindex: 0, role: "button",
      class: "county" + (county.code === selected ? " selected" : ""), "data-code": county.code,
      "aria-pressed": county.code === selected,
      "aria-label": `${county.name}, ${label(valueOf(county))}`,
    });
    path.addEventListener("click", () => selectCounty(county.code));
    path.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      selectCounty(county.code);
      map.querySelector(`[data-code="${county.code}"]`).focus();
    });
    addTooltip(path, `${metric === "sales" ? whole(county.sales) : county.per1000.toFixed(1)} RON`, county.name);
  }

  for (const { properties, geometry } of shapes) {
    const county = byCode[properties.code];
    let [x, y] = centerOf(geometry);
    if (county.code === "B") {
      add(map, "path", { class: "leader", d: `M${x},${y}L${x + 62},${y + 100}h24` });
      add(map, "text", { class: "callout", x: x + 94, y: y + 100, "font-weight": 600 }, county.name);
      add(map, "text", { class: "callout", x: x + 94, y: y + 120, fill: "#5f6368" },
        `${metric === "sales" ? whole(county.sales) : county.per1000.toFixed(1)} RON`);
      continue;
    }
    if (county.code === "IF") y -= 22; // keep clear of București
    add(map, "text", { x, y, fill: colorIndex(valueOf(county)) >= 4 ? "#fff" : "#17181a" }, county.code);
  }

  const { unit, limits } = METRICS[metric];
  const text = (n) => (n >= 1000 ? n / 1000 + "k" : n);
  $("legend").replaceChildren();
  add($("legend"), "span", {}, unit);
  COLORS.forEach((color, i) => {
    const range = i === 0 ? `under ${text(limits[0])}` : i === 5 ? `${text(limits[4])} and over` : `${text(limits[i - 1])}–${text(limits[i])}`;
    const item = add($("legend"), "span");
    add(item, "i", { style: `background:${color}` });
    item.append(range);
  });
}

/* ---------- top 10 ---------- */

function drawTop10() {
  const top = [...counties].sort((a, b) => valueOf(b) - valueOf(a)).slice(0, 10);
  $("top-unit").textContent = METRICS[metric].unit;
  $("top10").replaceChildren();
  for (const county of top) {
    const row = add($("top10"), "button", {
      class: "row" + (county.code === selected ? " selected" : ""), "aria-pressed": county.code === selected,
    });
    add(row, "span", {}, county.name);
    const bar = add(row, "span", { class: "bar" });
    add(bar, "i", { style: `width:${(100 * valueOf(county)) / valueOf(top[0])}%` });
    add(bar, "span", { class: "muted" }, label(valueOf(county)));
    row.addEventListener("click", () => selectCounty(county.code));
  }
}

function drawCounties() {
  if (borders) drawMap();
  drawTop10();
  const county = counties.find((c) => c.code === selected);
  $("clear").hidden = !county;
  $("clear").textContent = county ? `${county.name} ✕` : "";
  $("clear").setAttribute("aria-label", "Show all Romania");
  $("daily-title").textContent = county ? `Sales by day in ${county.name}, RON` : "Sales by day, RON";
}

/* ---------- four figures and sales by day ---------- */

function drawDaily(rows) {
  const sales = Array(30).fill(0); // days without orders stay 0
  for (const row of rows) sales[row.day - 1] = row.sales;

  const highest = Math.max(...sales, 1);
  const step = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000].find((s) => s * 4 >= highest) || highest / 4;
  const top = step * Math.ceil(highest / step);

  const chart = $("daily");
  chart.replaceChildren();
  for (let value = 0; value <= top; value += step) {
    const line = add(chart, "div", { class: "grid", style: `bottom:${(100 * value) / top}%` });
    add(line, "span", {}, top >= 10000 && value ? value / 1000 + "k" : whole(value));
  }
  const days = add(chart, "div", { class: "days" });
  sales.forEach((value, i) => {
    const day = add(days, "div", { class: "day", tabindex: 0, role: "img", "aria-label": `${i + 1} November, ${whole(value)} RON` });
    add(day, "i", { style: `height:${(100 * value) / top}%` });
    if (value === highest) add(day, "b", { style: `bottom:${(100 * value) / top}%` }, short(value));
    add(day, "span", {}, i + 1);
    addTooltip(day, `${whole(value)} RON`, `${i + 1} November`);
  });
}

async function loadFigures() {
  const county = selected;
  const filter = county ? `?county=${county}` : "";
  const [summary, daily] = await Promise.all([getJson("/api/summary" + filter), getJson("/api/daily" + filter)]);
  if (county !== selected) return; // another county was clicked meanwhile

  $("total-sales").textContent = whole(summary.total_sales) + " RON";
  $("orders").textContent = whole(summary.orders);
  $("average-order").textContent = whole(summary.average_order) + " RON";
  $("active-customers").textContent = whole(summary.active_customers);
  drawDaily(daily);
}

/* ---------- start ---------- */

function showError() {
  $("error").textContent = "The data could not be loaded. Is MySQL running, is .env filled in, and did you run import_data.py?";
  $("error").hidden = false;
}

async function start() {
  counties = await getJson("/api/counties");
  borders = await getJson("/static/romania-counties.geojson");
  drawCounties();
  await loadFigures();
}

document.querySelectorAll(".switch button").forEach((button) => {
  button.addEventListener("click", () => {
    metric = button.dataset.metric;
    document.querySelectorAll(".switch button").forEach((b) => b.setAttribute("aria-pressed", b === button));
    drawCounties();
  });
});
$("clear").addEventListener("click", () => selectCounty(selected));
start().catch(showError);
