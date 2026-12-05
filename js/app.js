const USE_SAMPLE = false; // set to false for live data
const ALERTS_URL = USE_SAMPLE
  ? "data/sample-alerts.json"
  : "https://api.weather.gov/alerts/active?event=Tornado%20Warning";

const statusEl = document.getElementById("status");
const listEl = document.getElementById("warnings");

async function getJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

function makeLink(text, url) {
  const link = document.createElement("a");
  link.textContent = text;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function makeCard(alert, data) {
  const p = alert.properties;
  const card = document.createElement("article");

  const title = document.createElement("h2");
  title.textContent = p.areaDesc;

  const until = document.createElement("p");
  until.textContent = `Until ${new Date(p.ends || p.expires).toLocaleString()}`;
  card.append(title, until);

  const detection = p.parameters?.tornadoDetection?.[0];
const threat = p.parameters?.tornadoDamageThreat?.[0];

const labels = [];
if (threat === "CATASTROPHIC") labels.push("TORNADO EMERGENCY");
else if (threat === "CONSIDERABLE") labels.push("PDS");
if (detection === "OBSERVED") labels.push("CONFIRMED");
else if (detection === "RADAR INDICATED") labels.push("RADAR INDICATED");

for (const text of labels) {
  const badge = document.createElement("strong");
  badge.className = "badge";
  badge.textContent = text;
  title.after(badge);
}

  // Set removes stations that cover more than one county in the warning
  const ids = new Set((p.geocode?.SAME ?? []).flatMap(code => data.counties[code] ?? []));
  const stations = [...ids].map(id => data.stations[id]).filter(Boolean);

  for (const station of stations) {
    card.append(makeLink(station.name, station.live));
  }
    for (const area of p.areaDesc.split(";")) {
      const [county, state = ""] = area.split(",").map(part => part.trim());
      const query = encodeURIComponent(`${county} County ${state} local news station live`);
      card.append(makeLink(
        `Search YouTube: ${county}`,
        `https://www.youtube.com/results?search_query=${query}`
      ));
    }
  
  return card;
}

async function refresh() {
  try {
    const [alerts, data] = await Promise.all([getJson(ALERTS_URL), getJson("data/stations.json")]);
    const features = alerts.features.sort(
      (a, b) => new Date(b.properties.sent) - new Date(a.properties.sent));

    listEl.replaceChildren(...features.map(a => makeCard(a, data)));
    const count = features.length ? `${features.length} warning(s)` : "No active tornado warnings";
    const mode = USE_SAMPLE ? "SAMPLE DATA. " : "";
    statusEl.textContent = `${mode}${count}. Updated ${new Date().toLocaleTimeString()}`;
  } catch (error) {
    console.error(error);
    statusEl.textContent = "Could not load data. Anything shown below may be out of date.";
  }
}

refresh();
setInterval(refresh, 60000);