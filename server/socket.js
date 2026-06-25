import { Server } from "socket.io";
import { createWorker } from "mediasoup";
import { rooms } from "./rooms.js";

let worker;

// -----------------------------
// MEDIASOUP CODECS
// -----------------------------
const mediaCodecs = [
  {
    kind: "audio",
    mimeType: "audio/opus",
    clockRate: 48000,
    channels: 2,
  },
  {
    kind: "video",
    mimeType: "video/VP8",
    clockRate: 90000,
    parameters: {
      "x-google-start-bitrate": 1000,
    },
  },
];

// -----------------------------
// TRANSPORT OPTIONS (LAN SAFE)
// -----------------------------
const webRtcTransportOptions = {
  listenIps: [
    {
      ip: "0.0.0.0",
      announcedIp: null, // ✅ IMPORTANT for same-network testing
    },
  ],
  enableUdp: true,
  enableTcp: true,
  preferUdp: true,
};

// -----------------------------
// INIT SOCKET + MEDIASOUP
// -----------------------------
export const initSocket = async (httpServer) => {
  worker = await createWorker();

  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("✅ User connected:", socket.id);

    // -----------------------------
    // JOIN ROOM
    // -----------------------------
    socket.on("joinRoom", async ({ roomId }, callback) => {
      let room = rooms.get(roomId);

      if (!room) {
        const router = await worker.createRouter({ mediaCodecs });
        room = {
          router,
          peers: new Map(),
        };
        rooms.set(roomId, room);
      }

      socket.join(roomId);
      socket.roomId = roomId;

      room.peers.set(socket.id, {
        socket,
        transports: [],
        producers: [],
        consumers: [],
      });

      // send RTP capabilities
      callback(room.router.rtpCapabilities);
    });

    // -----------------------------
    // CREATE TRANSPORT
    // -----------------------------
    socket.on("createTransport", async ({ direction }, callback) => {
      const room = rooms.get(socket.roomId);
      const transport = await room.router.createWebRtcTransport(
        webRtcTransportOptions
      );

      transport.appData = { direction };

      transport.on("dtlsstatechange", (state) => {
        if (state === "closed") transport.close();
      });

      transport.on("icestatechange", (state) => {
        console.log("ICE state:", state);
      });

      room.peers.get(socket.id).transports.push(transport);

      callback({
        id: transport.id,
        iceParameters: transport.iceParameters,
        iceCandidates: transport.iceCandidates,
        dtlsParameters: transport.dtlsParameters,
      });
    });

    // -----------------------------
    // CONNECT TRANSPORT
    // -----------------------------
    socket.on(
      "connectTransport",
      async ({ transportId, dtlsParameters }, callback) => {
        const room = rooms.get(socket.roomId);
        const peer = room.peers.get(socket.id);

        const transport = peer.transports.find(
          (t) => t.id === transportId
        );

        if (transport.dtlsState !== "connected") {
          await transport.connect({ dtlsParameters });
        }

        callback();
      }
    );

    // -----------------------------
    // GET PRODUCERS (for late joiners)
    // -----------------------------
    socket.on("getProducers", (callback) => {
      const room = rooms.get(socket.roomId);
      const producerIds = [];
      
      for (const [id, peer] of room.peers) {
        if (id !== socket.id) {
          peer.producers.forEach((p) => producerIds.push(p.id));
        }
      }
      
      callback(producerIds);
    });

    // -----------------------------
    // PRODUCE
    // -----------------------------
    socket.on(
      "produce",
      async ({ transportId, kind, rtpParameters }, callback) => {
        const room = rooms.get(socket.roomId);
        const peer = room.peers.get(socket.id);

        const transport = peer.transports.find(
          (t) => t.id === transportId
        );

        const producer = await transport.produce({
          kind,
          rtpParameters,
        });

        peer.producers.push(producer);

        // notify others
        socket.to(socket.roomId).emit("newProducer", {
          producerId: producer.id,
        });

        callback({ id: producer.id });
      }
    );

    // -----------------------------
    // CONSUME
    // -----------------------------
    socket.on(
      "consume",
      async ({ transportId, producerId, rtpCapabilities }, callback) => {
        const room = rooms.get(socket.roomId);
        const router = room.router;

        if (!router.canConsume({ producerId, rtpCapabilities })) {
          return;
        }

        const peer = room.peers.get(socket.id);
        const transport = peer.transports.find(
          (t) => t.id === transportId
        );

        const consumer = await transport.consume({
          producerId,
          rtpCapabilities,
          paused: true,
        });

        peer.consumers.push(consumer);

        callback({
          id: consumer.id,
          producerId,
          kind: consumer.kind,
          rtpParameters: consumer.rtpParameters,
        });
      }
    );

    // -----------------------------
    // RESUME CONSUMER
    // -----------------------------
    socket.on("resumeConsumer", async ({ consumerId }) => {
      const room = rooms.get(socket.roomId);
      const peer = room.peers.get(socket.id);

      const consumer = peer.consumers.find(
        (c) => c.id === consumerId
      );

      await consumer.resume();
    });

    // -----------------------------
    // DISCONNECT
    // -----------------------------
    socket.on("disconnect", () => {
      console.log("❌ User disconnected:", socket.id);

      const room = rooms.get(socket.roomId);
      if (!room) return;

      const peer = room.peers.get(socket.id);
      if (!peer) return;

      socket.to(socket.roomId).emit("peerLeft", {
        socketId: socket.id,
      });

      peer.producers.forEach((p) => p.close());
      peer.consumers.forEach((c) => c.close());
      peer.transports.forEach((t) => t.close());

      room.peers.delete(socket.id);

      if (room.peers.size === 0) {
        room.router.close();
        rooms.delete(socket.roomId);
      }
    });
  });
};
























// import { Server } from "socket.io";
// import { createWorker } from "mediasoup";
// import { rooms } from "./rooms.js";

// let worker;

// // mediasoup config
// const mediaCodecs = [
//   {
//     kind: "audio",
//     mimeType: "audio/opus",
//     clockRate: 48000,
//     channels: 2,
//   },
//   {
//     kind: "video",
//     mimeType: "video/VP8",
//     clockRate: 90000,
//     parameters: {
//       "x-google-start-bitrate": 1000,
//     },
//   },
// ];

// const webRtcTransportOptions = {
//   listenIps: [
//     {
//       ip: "0.0.0.0",
//       announcedIp: "192.168.31.196"
//     }
//   ],
//   enableUdp: true,
//   enableTcp: true,
//   preferUdp: true
// };


// // const webRtcTransportOptions = {
// //   listenIps: [
// //     {
// //       ip: "0.0.0.0",
// //       announcedIp: null, // set public IP in production
// //     },
// //   ],
// //   enableUdp: true,
// //   enableTcp: true,
// //   preferUdp: true,
// // };

// export const initSocket = async (httpServer) => {
//   worker = await createWorker();

//   const io = new Server(httpServer, {
//     cors: {
//       origin: "*",
//       methods: ["GET", "POST"],
//     },
//   });

//   io.on("connection", (socket) => {
//     console.log("✅ user connected:", socket.id);

//     // -----------------------------
//     // JOIN ROOM
//     // -----------------------------
//     socket.on("joinRoom", async ({ roomId }, callback) => {
//       let room = rooms.get(roomId);

//       if (!room) {
//         const router = await worker.createRouter({ mediaCodecs });
//         room = {
//           router,
//           peers: new Map(),
//         };
//         rooms.set(roomId, room);
//       }
//       socket.join(roomId); // ✅ ADD THIS LINE

//       room.peers.set(socket.id, {
//         socket,
//         transports: [],
//         producers: [],
//         consumers: [],
//       });

//       socket.roomId = roomId;

//       callback(room.router.rtpCapabilities);
//     });

//     // -----------------------------
//     // CREATE TRANSPORT
//     // -----------------------------
//     socket.on("createTransport", async ({ direction }, callback) => {
//       const room = rooms.get(socket.roomId);
//       const transport = await room.router.createWebRtcTransport(
//         webRtcTransportOptions,
//       );

//       transport.appData = { direction }; //It is just a custom meta deta

//       room.peers.get(socket.id).transports.push(transport);

//       callback({
//         id: transport.id,
//         iceParameters: transport.iceParameters,
//         iceCandidates: transport.iceCandidates,
//         dtlsParameters: transport.dtlsParameters,
//       });
//     });

//     // -----------------------------
//     // CONNECT TRANSPORT
//     // -----------------------------
//     socket.on(
//       "connectTransport",
//       async ({ transportId, dtlsParameters }, callback) => {
//         const room = rooms.get(socket.roomId);
//         const peer = room.peers.get(socket.id);

//         const transport = peer.transports.find((t) => t.id === transportId);
//         await transport.connect({ dtlsParameters });

//         callback();
//       },
//     );

//     // -----------------------------
//     // PRODUCE
//     // -----------------------------
//     socket.on(
//       "produce",
//       async ({ transportId, kind, rtpParameters }, callback) => {
//         const room = rooms.get(socket.roomId);
//         const peer = room.peers.get(socket.id);

//         const transport = peer.transports.find((t) => t.id === transportId);

//         const producer = await transport.produce({
//           kind,
//           rtpParameters,
//         });

//         peer.producers.push(producer);

//         // notify other peers in room
//         for (const [id, otherPeer] of room.peers) {
//           if (id !== socket.id) {
//             otherPeer.socket.emit("newProducer", {
//               producerId: producer.id,
//             });
//           }
//         }

//         callback({ id: producer.id });
//       },
//     );

//     // -----------------------------
//     // GET EXISTING PRODUCERS
//     // -----------------------------
//     socket.on("getProducers", (callback) => {
//       const room = rooms.get(socket.roomId);
//       const producerIds = [];

//       for (const [id, peer] of room.peers) {
//         if (id !== socket.id) {
//           peer.producers.forEach((p) => producerIds.push(p.id));
//         }
//       }

//       callback(producerIds);
//     });

//     // -----------------------------
//     // CONSUME
//     // -----------------------------
//     socket.on(
//       "consume",
//       async ({ transportId, producerId, rtpCapabilities }, callback) => {
//         const room = rooms.get(socket.roomId);
//         const router = room.router;

//         if (!router.canConsume({ producerId, rtpCapabilities })) {
//           return;
//         }

//         const peer = room.peers.get(socket.id);
//         const transport = peer.transports.find((t) => t.id === transportId);

//         const consumer = await transport.consume({
//           producerId,
//           rtpCapabilities,
//           paused: true,
//         });

//         peer.consumers.push(consumer);

//         callback({
//           id: consumer.id,
//           producerId,
//           kind: consumer.kind,
//           rtpParameters: consumer.rtpParameters,
//         });
//       },
//     );

//     socket.on("resumeConsumer", async ({ consumerId }) => {
//       const room = rooms.get(socket.roomId);
//       const peer = room.peers.get(socket.id);

//       const consumer = peer.consumers.find((c) => c.id === consumerId);
//       await consumer.resume();
//     });

//     // -----------------------------
//     // DISCONNECT
//     // -----------------------------
//     socket.on("disconnect", () => {
//       console.log("❌ user disconnected:", socket.id);

//       const room = rooms.get(socket.roomId);
//       if (!room) return;

//       const peer = room.peers.get(socket.id);
//       if (!peer) return;

//       // 🔔 notify other users FIRST
//       socket.to(socket.roomId).emit("peerLeft", {
//         socketId: socket.id,
//       });

//       // close mediasoup resources
//       peer.producers.forEach((p) => p.close());
//       peer.consumers.forEach((c) => c.close());
//       peer.transports.forEach((t) => t.close());

//       room.peers.delete(socket.id);

//       if (room.peers.size === 0) {
//         room.router.close();
//         rooms.delete(socket.roomId);
//       }
//     });
//   });
// };

