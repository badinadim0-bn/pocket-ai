require("dotenv").config();

const express = require("express");
const fs = require("fs");
const path = require("path");
const OpenAI = require("openai");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "conversations.json");

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "{}", "utf8");

function readStore() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8") || "{}"); }
  catch { return {}; }
}
function writeStore(store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
}
function getClient() {
  if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === "put_your_api_key_here") {
    throw new Error("API key missing. Open the .env file and add your GROQ API key.");
  }
  return new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1"
  });
}

app.get("/api/history", (req, res) => {
  const store = readStore();
  res.json({ conversations: Object.values(store).sort((a,b) => b.updatedAt - a.updatedAt) });
});

app.get("/api/history/:id", (req, res) => {
  const conversation = readStore()[req.params.id];
  res.json({ conversation: conversation || null });
});

app.delete("/api/history/:id", (req, res) => {
  const store = readStore();
  delete store[req.params.id];
  writeStore(store);
  res.json({ ok: true });
});

app.post("/api/chat", async (req, res) => {
  const { conversationId, message } = req.body || {};
  if (typeof conversationId !== "string" || !/^[a-zA-Z0-9_-]{8,80}$/.test(conversationId)) {
    return res.status(400).json({ error: "Invalid conversation. Please refresh the page and try again." });
  }
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Please type a message first." });
  }
  if (message.length > 12000) {
    return res.status(400).json({ error: "Message is too long. Please keep it under 12,000 characters." });
  }

  const store = readStore();
  const conversation = store[conversationId] || {
    id: conversationId, title: message.trim().slice(0, 42), messages: [], updatedAt: Date.now()
  };
  conversation.messages.push({ role: "user", content: message.trim(), createdAt: Date.now() });
  conversation.updatedAt = Date.now();
  store[conversationId] = conversation;
  writeStore(store);

  try {
    const client = getClient();
    const history = conversation.messages.slice(-20).map(m => ({
      role: m.role, content: m.content
    }));
    const response = await client.chat.completions.create({
      model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: "You are a helpful, clear AI assistant. Answer the user's question accurately. If you are unsure, say so." },
        ...history
      ]
    });
    const answer = (response.choices[0]?.message?.content || "").trim() || "I couldn't generate a text response. Please try again.";
    conversation.messages.push({ role: "assistant", content: answer, createdAt: Date.now() });
    conversation.updatedAt = Date.now();
    writeStore(store);
    res.json({ answer, conversation });
  } catch (err) {
    const detail = err && err.message ? err.message : "Unknown error";
    let friendly = "The AI could not respond right now. Please try again.";
    if (detail.includes("API key") || detail.includes("Incorrect API key") || detail.includes("invalid_api_key")) {
      friendly = "Your API key is missing or invalid. Check the GROQ_API_KEY value in .env, then restart the app.";
    } else if (detail.includes("quota") || detail.includes("billing")) {
      friendly = "Your API account may have no available quota. Check your Groq console.";
    } else if (detail.includes("model")) {
      friendly = "The selected model may not be available. Check GROQ_MODEL in .env. Use llama-3.1-8b-instant";
    } else if (detail.includes("timed out") || detail.includes("timeout")) {
      friendly = "The AI took too long to respond. Please try again.";
    }
    console.error("AI request failed:", detail);
    res.status(502).json({ error: friendly });
  }
});

app.listen(PORT, () => {
  console.log(`Pocket AI Chat is running at http://localhost:${PORT}`);
});
