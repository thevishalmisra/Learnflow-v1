import { readFile } from "node:fs/promises";

const required = (name) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}. Add it to .env.local.`);
  return value;
};

const geminiKey = required("GEMINI_API_KEY");
const supabaseUrl = required("SUPABASE_URL").replace(/\/$/, "");
const serviceKey = required("SUPABASE_SERVICE_ROLE_KEY");
const embeddingModel = process.env.GEMINI_EMBEDDING_MODEL?.trim() || "gemini-embedding-001";
const documents = JSON.parse(await readFile(new URL("../knowledge/error-guides.json", import.meta.url), "utf8"));

async function embed(text, taskType, title) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(embeddingModel)}:embedContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
      body: JSON.stringify({
        content: { parts: [{ text }] },
        taskType,
        title,
        outputDimensionality: 768,
      }),
    },
  );
  if (!response.ok) throw new Error(`Gemini embedding failed (${response.status}).`);
  const data = await response.json();
  const values = data.embedding?.values ?? data.embeddings?.[0]?.values;
  if (!Array.isArray(values) || values.length !== 768) {
    throw new Error(`Expected a 768-dimension embedding, received ${values?.length ?? 0}.`);
  }
  return values;
}

for (const [index, document] of documents.entries()) {
  const text = `Language: ${document.language}\nError type: ${document.errorType}\nTitle: ${document.title}\n${document.content}`;
  const embedding = await embed(text, "RETRIEVAL_DOCUMENT", document.title);
  const response = await fetch(
    `${supabaseUrl}/rest/v1/error_knowledge?on_conflict=source_id`,
    {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        source_id: document.sourceId,
        title: document.title,
        content: document.content,
        language: document.language,
        error_type: document.errorType,
        source_name: "LearnFlow reference",
        source_url: document.sourceUrl,
        embedding,
        updated_at: new Date().toISOString(),
      }),
    },
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase upsert failed for ${document.sourceId} (${response.status}): ${detail}`);
  }
  process.stdout.write(`Ingested ${index + 1}/${documents.length}: ${document.title}\n`);
}

process.stdout.write("RAG knowledge ingestion complete.\n");
