import express from "express";
import http from "http";
import { initSocket } from "./socket.js";

const app = express();
const server = http.createServer(app);

// basic route
app.get("/", (req, res) => {
  res.send("Mediasoup SFU Server Running");
});

// 🔥 IMPORTANT: initialize socket.io + mediasoup
initSocket(server);

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
