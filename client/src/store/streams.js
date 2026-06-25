const streams = [];
const listeners = [];

export const addStream = (streamObj) => {
  // Prevent duplicate streams by id
  if (streams.find(s => s.id === streamObj.id)) {
    console.log(`[streams] Stream with id ${streamObj.id} already exists, skipping.`);
    return;
  }
  streams.push(streamObj);
  console.log(`[streams] Added stream:`, streamObj);
  listeners.forEach(cb => cb([...streams]));
};

export const removeStream = (id) => {
  const index = streams.findIndex(s => s.id === id);
  if (index !== -1) {
    streams.splice(index, 1);
    listeners.forEach(cb => cb([...streams]));
  }
};

export const subscribeStreams = (cb) => {
  listeners.push(cb);
};





// const streams = [];
// const listeners = [];

// export const addStream = (streamObj) => {
//   streams.push(streamObj);
//   listeners.forEach(l => l([...streams]));
// };

// export const removeStream = (id) => {
//   const index = streams.findIndex(s => s.id === id);
//   if (index !== -1) {
//     streams.splice(index, 1);
//     listeners.forEach(l => l([...streams]));
//   }
// };

// export const subscribeStreams = (cb) => {
//   listeners.push(cb);
// };
