function convert(stationRows, countyRows) {
    const problems = [];
    const stations = {};
    const markets = {};
    const counties = {};
    const clean = value => String(value ?? "").trim();
  
    stationRows.forEach((row, i) => {
      const [market, name, live] = [row.market, row.name, row.live_url].map(clean);
      if (!market && !name && !live) return;
      if (!market || !name || !/^https?:\/\//.test(live)) {
        problems.push(`Stations row ${i + 2}: needs market, name and a full web address`);
        return;
      }
      const id = `s${i + 2}`;
      stations[id] = { name, live };
      (markets[market] ??= []).push(id);
    });
  
    countyRows.forEach((row, i) => {
      const code = clean(row.same_code);
      const market = clean(row.market);
      if (!code && !market) return;
      if (!/^\d{6}$/.test(code)) problems.push(`Counties row ${i + 2}: "${code}" is not six digits`);
      else if (!markets[market]) problems.push(`Counties row ${i + 2}: no stations for market "${market}"`);
      else counties[code] = [...new Set([...(counties[code] ?? []), ...markets[market]])];
    });
  
    return { data: { stations, counties }, problems };
  }
  
  if (typeof document !== "undefined") {
    document.getElementById("file").addEventListener("change", async event => {
      const out = document.getElementById("out");
      const file = event.target.files[0];
      if (!file) return;
      try {
        const book = XLSX.read(await file.arrayBuffer());
        const rows = name => {
          if (!book.Sheets[name]) throw new Error(`Missing tab: ${name}`);
          // blankrows keeps row numbers in messages matching Excel
          return XLSX.utils.sheet_to_json(book.Sheets[name], { defval: "", blankrows: true });
        };
        const { data, problems } = convert(rows("Stations"), rows("Counties"));
        if (problems.length) {
          out.textContent = "Fix these, then choose the file again:\n" + problems.join("\n");
          return;
        }
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        link.download = "stations.json";
        link.click();
        out.textContent = `Done: ${Object.keys(data.counties).length} counties. Move the downloaded stations.json into the data folder.`;
      } catch (error) {
        out.textContent = error.message;
      }
      event.target.value = "";
    });
  }
  if (typeof module !== "undefined") module.exports = convert;