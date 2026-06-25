const stream = await getUserMediaStream();

for (const track of stream.getTracks()) {
  await sendTransport.produce({ track });
}

sendTransport.on("produce", async ({ kind, rtpParameters }, callback) => {
  const producerId = await socket.emitWithAck("produce", {
    kind,
    rtpParameters,
  });

  callback({ id: producerId });
});

const consume = async (producerId) => {
  const { rtpCapabilities } = device;

  const data = await socket.emitWithAck("consume", {
    producerId,
    rtpCapabilities
  });

  const consumer = await recvTransport.consume({
    id: data.id,
    producerId: data.producerId,
    kind: data.kind,
    rtpParameters: data.rtpParameters
  });

  const stream = new MediaStream();
  stream.addTrack(consumer.track);

  return stream;
};

socket.emit("resumeConsumer");
