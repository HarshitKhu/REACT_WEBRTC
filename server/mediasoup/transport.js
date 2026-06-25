import { getRouter } from "./router.js";

export const createWebRtcTransport = async () => {
  const router = getRouter();

  const transport = await router.createWebRtcTransport({
    listenIps: [
      {
        ip: "127.0.0.1",      // server IP
        announcedIp: null    // public IP if deployed
      }
    ],
    enableUdp: true,
    enableTcp: true,
    preferUdp: true
  });

  return transport;
};
