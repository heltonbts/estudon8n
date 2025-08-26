import {
  useMultiFileAuthState,
  DisconnectReason,
} from "@whiskeysockets/baileys";
import baileys from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

export async function connectToWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState("auth_info_baileys");

  const makeWASocket = baileys.default;

  const sock = makeWASocket({
    logger: pino({ level: "silent" }),
    printQRInTerminal: true,
    auth: state,
  });

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log("QR Code recebido, escaneie com seu celular!");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "close") {
      const shouldReconnect =
        lastDisconnect?.error?.output?.statusCode !==
        DisconnectReason.loggedOut;
      console.log(
        "Conexão fechada por: ",
        lastDisconnect?.error,
        ", reconectando: ",
        shouldReconnect
      );

      if (shouldReconnect) {
        connectToWhatsApp();
      }
    } else if (connection === "open") {
      console.log("Conexão aberta com sucesso!");
    }
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("messages.upsert", async (m) => {
    const msg = m.messages[0];

  if (!msg?.message || msg.key.remoteJid === 'status@broadcast' || msg.key.fromMe) {
        return;
    }

    const sender = msg.key.remoteJid;
    const messageText =
      msg.message.conversation || msg.message.extendedTextMessage?.text;

    console.log(`Mensagem recebida de ${sender}: "${messageText}"`);

    if (!messageText || !sender) {
      return;
    }

    const webHookn8n = process.env.N8N;

    try {
      if (!webHookn8n) {
        console.log("url do webhook não definido");
        return;
      }
      const response = await axios.post(webHookn8n, {
        numero: sender,
        messageUser: messageText,
      });

      const messageForIA = await response.data.message

      console.log(messageForIA)

      await sock.sendMessage(sender, { text: messageForIA });

      console.log(messageForIA, "messagem da ia");

      return
    } catch (error) {
      console.log(error);
    }
  });
}
