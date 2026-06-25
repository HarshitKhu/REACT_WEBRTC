import { io } from "socket.io-client";

export const socket = io("http://192.168.31.196:3001", {
  transports: ["websocket"], // avoid polling issues
  reconnection: true,
});



// import { io } from "socket.io-client";

// export const socket = io("http://192.168.31.196:3001");




// const SERVER_URL =
//   window.location.hostname === "localhost"
//     ? "http://localhost:3001"
//     : window.location.origin;

// export const socket = io(SERVER_URL);



// export const socket = io("https://handleable-unsuspendible-elenor.ngrok-free.dev");



// // export const socket = io("http://localhost:3001", {
// //   transports: ["websocket"]
// // });



// // import { io } from "socket.io-client";
// // export const socket = io("http://localhost:3000");
