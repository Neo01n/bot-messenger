import express from "express";
import bodyParser from "body-parser";
import OpenAI from "openai";
import axios from "axios";

const app = express();
app.use(bodyParser.json());

const VERIFY_TOKEN = "miverifytoken123"; // puedes poner cualquier palabra
const PAGE_TOKEN = process.env.PAGE_TOKEN;

// Cliente OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Webhook de verificación
app.get("/webhook", (req, res) => {
  if (req.query["hub.verify_token"] === VERIFY_TOKEN) {
    return res.send(req.query["hub.challenge"]);
  }
  return res.status(403).send("Token inválido");
});

// Webhook principal (mensajes)
app.post("/webhook", async (req, res) => {
  const entry = req.body.entry?.[0];
  const messaging = entry.messaging?.[0];

  if (!messaging) return res.sendStatus(200);

  const sender = messaging.sender.id;
  const userMessage = messaging.message?.text;

  if (!userMessage) return res.sendStatus(200);

  // Enviar a GPT-4o
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content:
          "Eres un vendedor experto. Calientas leads, vendes, revives clientes y haces seguimiento."
      },
      { role: "user", content: userMessage }
    ]
  });

  const reply = completion.choices[0].message.content;

  // Responder al usuario en Messenger
  await axios.post(
    `https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_TOKEN}`,
    {
      recipient: { id: sender },
      message: { text: reply }
    }
  );

  return res.sendStatus(200);
});

// Para Render
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("BOT funcionando 🔥"));
