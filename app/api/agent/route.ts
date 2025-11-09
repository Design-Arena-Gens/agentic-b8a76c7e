import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const messages: Array<{ role: string; content: string }> = body?.messages ?? [];
  const last = messages[messages.length - 1]?.content?.toLowerCase?.() || "";

  const reply = routeIntent(last);

  return new Response(JSON.stringify({ reply }), {
    headers: { "Content-Type": "application/json" },
    status: 200,
  });
}

function routeIntent(text: string): string {
  if (!text) return fallback();

  if (/\b(remind|reminder|todo|task|note)\b/.test(text)) {
    return "I can manage your daily tasks. Tell me a task, due date, and priority. (Open the Catalog Assistant for listing tasks.)";
  }

  if (/(amazon|flipkart|meesho|myntra)/.test(text) && /(catalog|listing|upload|sheet|template)/.test(text)) {
    return "For marketplace listings, go to the Catalog Assistant page. Upload your catalog template and raw data; I will map and fill it for you.";
  }

  if (/upload.*(sheet|file)/.test(text)) {
    return "Please open the Catalog Assistant page and upload your catalog template (XLSX/CSV) and raw data. Then choose the marketplace.";
  }

  if (/hello|hi|hey/.test(text)) {
    return "Hello! How can I assist you today?";
  }

  if (/help|what can you do/.test(text)) {
    return "I can manage your daily tasks via chat/voice and automate catalog sheet filling for Amazon, Flipkart, Meesho, and Myntra from your raw data.";
  }

  return fallback();
}

function fallback() {
  return "I can help with tasks and catalog listings. Ask about reminders or go to the Catalog Assistant to upload your files.";
}
