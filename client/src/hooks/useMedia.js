export const getUserMediaStream = async () => {
  return await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: true
  });
};
