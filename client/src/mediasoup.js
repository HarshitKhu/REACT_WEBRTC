// import * as mediasoupClient from "mediasoup-client";
// import { socket } from "./socket";
// import { addStream } from "./store/streams";

// let device;
// let sendTransport;
// let recvTransport;

// let audioProducer;
// let videoProducer;

// const consumers = new Map();

// /**
//  * Join room and initialize mediasoup
//  */
// export const joinRoomAndInit = async (roomId) => {
//   // 1️⃣ Join room and get RTP capabilities
//   const routerRtpCapabilities = await socket.emitWithAck("joinRoom", {
//     roomId,
//   });

//   // 2️⃣ Create device
//   device = new mediasoupClient.Device();
//   await device.load({ routerRtpCapabilities });

//   // 3️⃣ Get local media
//   const localStream = await navigator.mediaDevices.getUserMedia({
//     audio: true,
//     video: true,
//   });

//   addStream({
//     id: "local",
//     stream: localStream,
//     isLocal: true,
//   });

//   // 4️⃣ Create SEND transport
//   sendTransport = await createTransport("send");

//   // 5️⃣ Produce tracks
//   const audioTrack = localStream.getAudioTracks()[0];
//   const videoTrack = localStream.getVideoTracks()[0];

//   if (audioTrack) {
//     audioProducer = await sendTransport.produce({ track: audioTrack });
//   }

//   if (videoTrack) {
//     videoProducer = await sendTransport.produce({ track: videoTrack });
//   }

//   // 6️⃣ Create RECV transport (waits for DTLS)
//   recvTransport = await createTransport("recv");

//   // 7️⃣ Consume existing producers (sent by server)
//   socket.on("existingProducers", async (producerIds) => {
//     for (const producerId of producerIds) {
//       await consume(producerId);
//     }
//   });

//   // 8️⃣ Consume new producers
//   socket.on("newProducer", async ({ producerId }) => {
//     await consume(producerId);
//   });
// };

// /**
//  * Create a WebRTC transport (send / recv)
//  */
// const createTransport = async (direction) => {
//   const params = await socket.emitWithAck("createTransport", { direction });

//   const transport =
//     direction === "send"
//       ? device.createSendTransport(params)
//       : device.createRecvTransport(params);

//   // DTLS connect
//   transport.on("connect", ({ dtlsParameters }, callback) => {
//     socket.emit(
//       "connectTransport",
//       {
//         transportId: transport.id,
//         dtlsParameters,
//       },
//       callback
//     );
//   });

//   // Produce only on SEND transport
//   if (direction === "send") {
//     transport.on("produce", ({ kind, rtpParameters }, callback) => {
//       socket.emit(
//         "produce",
//         {
//           transportId: transport.id,
//           kind,
//           rtpParameters,
//         },
//         ({ id }) => callback({ id })
//       );
//     });
//   }

//   // 🔥 IMPORTANT: wait until transport is connected
//   await new Promise((resolve) => {
//     transport.on("connectionstatechange", (state) => {
//       if (state === "connected") resolve();
//     });
//   });

//   return transport;
// };

// /**
//  * Consume a producer
//  */
// const consume = async (producerId) => {
//   if (consumers.has(producerId)) return;
//   if (!recvTransport) return;

//   const data = await socket.emitWithAck("consume", {
//     transportId: recvTransport.id,
//     producerId,
//     rtpCapabilities: device.rtpCapabilities,
//   });

//   const consumer = await recvTransport.consume({
//     id: data.id,
//     producerId: data.producerId,
//     kind: data.kind,
//     rtpParameters: data.rtpParameters,
//   });

//   consumers.set(producerId, consumer);

//   const stream = new MediaStream();
//   stream.addTrack(consumer.track);

//   addStream({
//     id: producerId,
//     stream,
//     isLocal: false,
//   });

//   // resume consumer (server side)
//   socket.emit("resumeConsumer", {
//     consumerId: consumer.id,
//   });
// };

// /**
//  * Controls
//  */
// export const muteAudio = async () => {
//   if (audioProducer) await audioProducer.pause();
// };

// export const unmuteAudio = async () => {
//   if (audioProducer) await audioProducer.resume();
// };

// export const cameraOff = async () => {
//   if (videoProducer) await videoProducer.pause();
// };

// export const cameraOn = async () => {
//   if (videoProducer) await videoProducer.resume();
// };

















import * as mediasoupClient from "mediasoup-client";
import { socket } from "./socket";
import { addStream } from "./store/streams";
//import { removeStreamById } from "./store/streams"; 

let device;
let sendTransport;
let recvTransport;
let audioProducer;
let videoProducer;
let screenProducer = null;
let screenStream = null;



// keep track to avoid duplicate consumers
const consumers = new Map();

/**
 * Join a room and start mediasoup
 */
export const joinRoomAndInit = async (roomId) => {
    // -----------------------------
    // 1️⃣ Join room & get router RTP capabilities
    // -----------------------------
  const rtpCapabilities = await socket.emitWithAck("joinRoom", { roomId });
  //------------------------------
  // 2️⃣ Create mediasoup device
  //------------------------------
  device = new mediasoupClient.Device();
  await device.load({ routerRtpCapabilities: rtpCapabilities });
  //------------------------
  // 3️⃣ Get local media
  //------------------------
  const localStream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: true
  });

  // add local stream to UI
  addStream({
    id: "local",
    stream: localStream,
    isLocal: true
  });

  //--------------------------
  // 4️⃣ Create SEND transport
  //--------------------------
// const iceServers = [
//   { urls: "stun:stun.l.google.com:19302" }
// ];


  sendTransport = await createTransport("send");

  //---------------------------
  // 5️⃣ Produce audio + video
  //---------------------------
  const audioTrack = localStream.getAudioTracks()[0];
  const videoTrack = localStream.getVideoTracks()[0];

 if (audioTrack) {
  audioProducer = await sendTransport.produce({ track: audioTrack });
}

if (videoTrack) {
  videoProducer = await sendTransport.produce({ track: videoTrack });
}

  //---------------------------
  // 6️⃣ Create RECV transport
  //---------------------------
  recvTransport = await createTransport("recv");

 

  //------------------------------------------
  // 7️⃣ Consume existing producers (late join)
  //-------------------------------------------
  const existingProducers = await socket.emitWithAck("getProducers");
  for (const producerId of existingProducers) {
    await consume(producerId);
  }
  //-----------------------------------
  // 8️⃣ Listen for new producers
  //----------------------------------
  socket.on("newProducer", async ({ producerId }) => {
    await consume(producerId);
  });
};

/**
 * Create WebRTC transport (send / recv)
 */
const createTransport = async (direction) => {
  const params = await socket.emitWithAck("createTransport", { direction });

  const transport =
    direction === "send"                              //---------------------------------------IMPORTANT----------------------------------------------------
      ? device.createSendTransport(params)            //When we createSendTransport so it creates two event first is connnect who return dtls parameters
      : device.createRecvTransport(params);           //  and second is produce event who returns parameters(kind and rtpParameters),callback and errorback
                                                      //----------------------------------------------------------------------------------------------------

  // connect transport
  transport.on("connect", ({ dtlsParameters }, callback) => {      
                                                                 
    socket.emit(
      "connectTransport",                                         
      {
        transportId: transport.id,                              
       dtlsParameters
      },
      callback                                                    
    );
  });

  // only SEND transport produces
  if (direction === "send") {
    transport.on("produce", ({ kind, rtpParameters }, callback) => {
      socket.emit(                                                     //What’s happening:
        "produce",                                                     //mediasoup-client triggers "produce" event
        {                                                              //You forward info to server
          transportId: transport.id,                                    //Server creates producer
          kind,                                                         
          rtpParameters
        },
        ({ id }) => callback({ id })                                   //Server responds with { id } You pass { id } back to mediasoup-client
      );                                                              // Bcz starting producing before client make sure that server has producer through id
    });
  }
  // 🔥 IMPORTANT: wait until transport is connected
  await new Promise((resolve) => {
    transport.on("connectionstatechange", (state) => {
      if (state === "connected") resolve();
    });
  });
  return transport;
};

/**
 * Consume a producer
 */
const consume = async (producerId) => {
  if (consumers.has(producerId)) return;
  if (!recvTransport) return;

  const data = await socket.emitWithAck("consume", {
    transportId: recvTransport.id,
    producerId,
    rtpCapabilities: device.rtpCapabilities
  });

  const consumer = await recvTransport.consume({
    id: data.id,
    producerId: data.producerId,
    kind: data.kind,
    rtpParameters: data.rtpParameters
  });

  consumers.set(producerId, consumer);

  const stream = new MediaStream();
  stream.addTrack(consumer.track);

  // add remote stream to UI
  addStream({
    id: producerId,
    stream,
    isLocal: false
  });

  // resume consumer
  socket.emit("resumeConsumer", {
    consumerId: consumer.id
  });
};








export const muteAudio = async () => {
  if (!audioProducer) return;
  await audioProducer.pause();
};

export const unmuteAudio = async () => {
  if (!audioProducer) return;
  await audioProducer.resume();
};

export const cameraOff = async () => {
  if (!videoProducer) return;
  await videoProducer.pause();
};

export const cameraOn = async () => {
  if (!videoProducer) return;
  await videoProducer.resume();
};


/**
 * Start screen sharing
 */
export const startScreenShare = async () => {
  if (!sendTransport) return;
  if (screenProducer) return;

  screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: true,
    audio: false
  });

  const screenTrack = screenStream.getVideoTracks()[0];

  screenProducer = await sendTransport.produce({
    track: screenTrack,
    appData: { type: "screen" }
  });

  // stop sharing when user clicks "Stop sharing"
  screenTrack.onended = () => {
    stopScreenShare();
  };
};

/**
 * Stop screen sharing
 */
export const stopScreenShare = async () => {
  if (!screenProducer) return;

  screenProducer.close();
  screenProducer = null;

  if (screenStream) {
    screenStream.getTracks().forEach(t => t.stop());
    screenStream = null;
  }
};



