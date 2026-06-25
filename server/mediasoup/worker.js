import mediasoup from "mediasoup";

let worker;

export const createWorker = async () => {
  worker = await mediasoup.createWorker();
  return worker;
};

export const getWorker = () => worker;
