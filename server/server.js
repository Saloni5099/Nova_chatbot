require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const axios = require("axios");
const Sentiment = require("sentiment");

const app = express();
app.use(cors());
app.use(express.json());
const sentiment = new Sentiment();

mongoose.connect(process.env.MONGO_URI);

const MemorySchema = new mongoose.Schema({
  userId: String,
  facts: Object,
  tone: String,
  summary: String
});
const Memory = mongoose.model("Memory", MemorySchema);

app.post("/chat", async (req, res) => {
  try {
    const { userId, message } = req.body;
    const lower = message.toLowerCase();

    let memory = await Memory.findOne({ userId });
    if (!memory) memory = new Memory({ userId, facts: {}, tone: "neutral", summary: "" });
    if (!memory.facts) memory.facts = {};


    const factPatterns = [
      { key: "favorite_color", regex: /(my favorite color is|my favourite colour is)\s+(.+)/ },
      { key: "city", regex: /(i live in|i live at)\s+(.+)/ },
      { key: "hobby", regex: /(i like|my hobby is)\s+(.+)/ }
    ];


    for (const { key, regex } of factPatterns) {
      const match = lower.match(regex);
      if (match) {
        const value = match[2].trim();

        if (memory.facts[key] && memory.facts[key] !== value) {
          return res.json({
            reply: `Earlier you told me your ${key} was ${memory.facts[key]}. Has that changed to ${value}?`
          });
        } else {
          memory.facts[key] = value;
        }
      }
    }

    if (lower.includes("what do you remember") || lower.includes("what is my")) {
      return res.json({
        reply: `Here is what I remember about you: ${JSON.stringify(memory.facts)}`
      });
    }

    const score = sentiment.analyze(message).score;
    if (score < -1) memory.tone = "empathetic";
    if (score > 2) memory.tone = "cheerful";

    if (lower.includes("my name is"))
      memory.facts.name = message.split("is")[1]?.trim();

    const prompt = `
You are Nova, a warm human companion. Never say you are an AI.
Tone: ${memory.tone}
User facts: ${JSON.stringify(memory.facts)}
Summary: ${memory.summary}

User: ${message}
Reply naturally.
`;

    let reply = "";

    try {
      const geminiRes = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`,
        { contents: [{ parts: [{ text: prompt }]}] },
        { params: { key: process.env.GEMINI_API_KEY } }
      );
      reply = geminiRes.data.candidates[0].content.parts[0].text;
    } catch (err) {
      if (err.response?.status === 429) {
        reply = "I'm thinking a little slower right now — can you try again in a moment?";
      } else {
        console.error(err.response?.data || err.message);
        reply = "Something went wrong on my side — please try again.";
      }
    }

    memory.summary += ` User: ${message} Bot: ${reply}`;
    await memory.save();

    res.json({ reply });

  } catch (err) {
    console.error("Chat error:", err.message);
    res.status(500).json({ reply: "Unexpected error occurred." });
  }
});


app.listen(5000, () => console.log("Server running on http://localhost:5000"));

