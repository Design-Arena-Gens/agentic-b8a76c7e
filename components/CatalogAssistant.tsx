"use client";

import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { autoMapHeaders, fillRows, HeaderMap } from "@/lib/mapping";

type FileInfo = { name: string; headers: string[]; rows: Record<string, any>[] };

type Marketplace = "Amazon" | "Flipkart" | "Meesho" | "Myntra";

export default function CatalogAssistant() {
  const [template, setTemplate] = useState<FileInfo | null>(null);
  const [raw, setRaw] = useState<FileInfo | null>(null);
  const [marketplace, setMarketplace] = useState<Marketplace>("Amazon");
  const [map, setMap] = useState<HeaderMap>({});

  const ready = !!template && !!raw;

  const autoMap = () => {
    if (!template || !raw) return;
    const m = autoMapHeaders(template.headers, raw.headers);
    setMap(m);
  };

  const handleTemplate = async (file: File) => {
    const parsed = await parseFile(file);
    setTemplate(parsed);
  };

  const handleRaw = async (file: File) => {
    const parsed = await parseFile(file);
    setRaw(parsed);
  };

  const output = useMemo(() => {
    if (!template || !raw) return null;
    const filled = fillRows(template.headers, raw.rows, map);
    return { headers: template.headers, rows: filled };
  }, [template, raw, map]);

  const download = () => {
    if (!output) return;
    const ws = XLSX.utils.json_to_sheet(output.rows, { header: output.headers });
    // Ensure header order in sheet matches template
    XLSX.utils.sheet_add_aoa(ws, [output.headers], { origin: "A1" });
    const wb = XLSX.utils.book_new();
    const sheetName = `${marketplace}_Catalog`;
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    const outName = `${marketplace}-filled-catalog.xlsx`;
    XLSX.writeFile(wb, outName);
  };

  return (
    <section className="card" style={{ display: "grid", gap: 16 }}>
      <div className="row wrap">
        <div>
          <label>Marketplace</label>
          <select className="input" value={marketplace} onChange={(e) => setMarketplace(e.target.value as Marketplace)}>
            <option>Amazon</option>
            <option>Flipkart</option>
            <option>Meesho</option>
            <option>Myntra</option>
          </select>
        </div>
      </div>

      <div className="grid two">
        <div>
          <h3>Catalog Template</h3>
          <input className="input" type="file" accept=".xlsx,.xls,.csv" onChange={(e) => e.target.files && handleTemplate(e.target.files[0])} />
          {template && (
            <div style={{ marginTop: 8 }}>
              <div className="badge">{template.name}</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>{template.headers.length} headers</div>
            </div>
          )}
        </div>
        <div>
          <h3>Raw Data</h3>
          <input className="input" type="file" accept=".xlsx,.xls,.csv" onChange={(e) => e.target.files && handleRaw(e.target.files[0])} />
          {raw && (
            <div style={{ marginTop: 8 }}>
              <div className="badge">{raw.name}</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>{raw.rows.length} rows, {raw.headers.length} headers</div>
            </div>
          )}
        </div>
      </div>

      <div className="row wrap">
        <button className="btn" onClick={autoMap} disabled={!ready}>Auto-map headers</button>
        <button className="btn secondary" onClick={() => setMap({})} disabled={!ready}>Clear mapping</button>
      </div>

      {ready && (
        <div style={{ overflowX: "auto" }}>
          <h3>Header Mapping</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 24px 1fr", gap: 8, alignItems: "center" }}>
            <strong>Template Header</strong>
            <div></div>
            <strong>Raw Header</strong>
            {template!.headers.map((th) => (
              <>
                <div key={th}>{th}</div>
                <div>?</div>
                <div>
                  <select
                    className="input"
                    value={map[th] ?? ""}
                    onChange={(e) => setMap((prev) => ({ ...prev, [th]: e.target.value || null }))}
                  >
                    <option value="">(unmapped)</option>
                    {raw!.headers.map((rh) => (
                      <option key={rh} value={rh}>{rh}</option>
                    ))}
                  </select>
                </div>
              </>
            ))}
          </div>
        </div>
      )}

      <div className="row wrap">
        <button className="btn" onClick={download} disabled={!output}>Download filled sheet</button>
      </div>
    </section>
  );
}

async function parseFile(file: File): Promise<FileInfo> {
  const buf = await file.arrayBuffer();
  const isCSV = file.name.toLowerCase().endsWith(".csv");
  if (isCSV) {
    const text = new TextDecoder().decode(buf);
    const rows = csvToJson(text);
    const headers = rows.length ? Object.keys(rows[0]) : [];
    return { name: file.name, headers, rows };
  }
  const wb = XLSX.read(buf);
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: "" });
  const headers = headerRowFromWorksheet(ws) ?? (rows.length ? Object.keys(rows[0]) : []);
  return { name: file.name, headers, rows };
}

function headerRowFromWorksheet(ws: XLSX.WorkSheet): string[] | null {
  const range = XLSX.utils.decode_range(ws["!ref"] || "");
  if (!range) return null;
  const headers: string[] = [];
  for (let c = range.s.c; c <= range.e.c; c++) {
    const cell = ws[XLSX.utils.encode_cell({ r: range.s.r, c })];
    const v = (cell?.v ?? "").toString().trim();
    headers.push(v || `COL_${c + 1}`);
  }
  return headers.every((h) => h === "" || /^COL_/.test(h)) ? null : headers;
}

function csvToJson(csv: string): Record<string, any>[] {
  const lines = csv.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const headers = splitCsvLine(lines[0]);
  const out: Record<string, any>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const row: Record<string, any> = {};
    headers.forEach((h, idx) => { row[h] = cols[idx] ?? ""; });
    out.push(row);
  }
  return out;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = ""; let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQ = !inQ; continue; }
    if (ch === ',' && !inQ) { result.push(cur); cur = ""; continue; }
    cur += ch;
  }
  result.push(cur);
  return result.map((s) => s.trim());
}
