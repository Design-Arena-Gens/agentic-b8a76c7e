"use client";

import CatalogAssistant from "@/components/CatalogAssistant";

export default function CatalogPage() {
  return (
    <main className="grid" style={{ marginTop: 16 }}>
      <section className="card">
        <h1>Catalog Assistant</h1>
        <p className="badge">Amazon / Flipkart / Meesho / Myntra</p>
        <p style={{ marginTop: 8 }}>
          Upload your marketplace template (XLSX/CSV) and your raw data file. I will map headers and generate a filled sheet to download.
        </p>
      </section>
      <CatalogAssistant />
    </main>
  );
}
