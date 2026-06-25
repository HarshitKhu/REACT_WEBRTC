export const rooms = new Map();

/*
rooms = {
  roomId: {
    router,
    peers: Map<socketId, peer>
  }
}
*/

// peer = {
//   socket,
//   transports: [],
//   producers: [],
//   consumers: []
// };

//Data Structure of Room
// rooms = {
//   roomId: {
//     room: {
//       router: routerUser,
//       peers: {
//         socketid: {
//           socketId: {
//             socket: userSocket,
//             transports: [],
//             producers: [],
//             consumers: [],
//           },
//         },
//       },
//     },
//   },
// };
