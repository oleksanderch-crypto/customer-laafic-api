import express from "express";
import crypto from "crypto";
import fetch from "node-fetch";

const app = express();
app.use(express.json());

const LAAFFIC_API_KEY = process.env.LAAFFIC_API_KEY;
const LAAFFIC_API_SECRET = process.env.LAAFFIC_API_SECRET;
const LAAFFIC_APP_ID = process.env.LAAFFIC_APP_ID;
const LAAFFIC_SENDER_ID = process.env.LAAFFIC_SENDER_ID;

// Опционально: проверка, что запрос реально пришел от Customer.io
const CUSTOMER_IO_WEBHOOK_SECRET = process.env.CUSTOMER_IO_WEBHOOK_SECRET;

app.post("/laaffic/send", async (req, res) => {
  try {
    const { phone, text, customer_id } = req.body;

    if (!phone || !text) {
      return res.status(400).json({ ok: false, error: "phone and text are required" });
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const sign = crypto
      .createHash("md5")
      .update(`${LAAFFIC_API_KEY}${LAAFFIC_API_SECRET}${timestamp}`)
      .digest("hex");

    const laafficResp = await fetch("https://api.laaffic.com/v3/sendSms", {
      method: "POST",
      headers: {
        "Content-Type": "application/json;charset=UTF-8",
        "Api-Key": LAAFFIC_API_KEY,
        "Timestamp": timestamp,
        "Sign": sign
      },
      body: JSON.stringify({
        appId: LAAFFIC_APP_ID,
        numbers: phone,
        content: text,
        senderId: LAAFFIC_SENDER_ID,
        orderId: customer_id || ""
      })
    });

    const data = await laafficResp.json();

    // Laaffic возвращает status=0 при успехе
    if (String(data.status) === "0") {
      return res.json({ ok: true, provider: "laaffic", response: data });
    }

    return res.status(502).json({ ok: false, provider: "laaffic", response: data });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
});

app.listen(3000, () => {
  console.log("Listening on :3000");
});