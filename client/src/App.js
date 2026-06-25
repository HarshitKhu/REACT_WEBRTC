import { useEffect, useState } from "react";
import VideoGrid from "./components/VideoGrid";
import { subscribeStreams } from "./store/streams";
import {
  joinRoomAndInit,
  muteAudio,
  unmuteAudio,
  cameraOff,
  cameraOn,
} from "./mediasoup";

function App() {
  const [streams, setStreams] = useState([]);
  const [muted, setMuted] = useState(false);
  const [cameraDisabled, setCameraDisabled] = useState(false);
 // const [sharing, setSharing] = useState(false);

  useEffect(() => {
    subscribeStreams(setStreams);
    joinRoomAndInit("room-1");
  }, []);

  const toggleMute = async () => {
    if (muted) {
      await unmuteAudio();
    } else {
      await muteAudio();
    }
    setMuted(!muted);
  };

  const toggleCamera = async () => {
    if (cameraDisabled) {
      await cameraOn();
    } else {
      await cameraOff();
    }
    setCameraDisabled(!cameraDisabled);
  };

  // const toggleScreen = async () => {
  //   if (sharing) {
  //     await startScreenShare();
  //   } else {
  //     await stopScreenShare();
  //   }
  //   setSharing(!sharing);
  // };

  return (
    <div style={{ background: "#111", minHeight: "100vh", padding: "10px" }}>
      <h2 style={{ color: "white", textAlign: "center" }}>
        Mediasoup Multi-User Room
      </h2>

      <button
        onClick={toggleMute}
        style={{
          padding: "10px 16px",
          marginBottom: "10px",
          background: muted ? "#b91c1c" : "#16a34a",
          color: "white",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
        }}
      >
        {muted ? "Unmute 🔊" : "Mute 🔇"}
      </button>
      <button
        onClick={toggleCamera}
        style={{
          magin: "10px",
          padding: "10px 16px",
          background: cameraDisabled ? "#b91c1c" : "#2563eb",
          color: "white",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
        }}
      >
        {cameraDisabled ? "Camera On 🎥" : "Camera Off 🚫"}
      </button>

      {/* <button
        onClick={toggleScreen}
        style={{
          padding: "10px 16px",
          marginBottom: "10px",
          background: sharing ? "#b91c1c" : "#2563eb",
          color: "white",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
        }}
      >
        {sharing ? "Stop Screen Share" : "Start Screen Share"}
      </button> */}

      <VideoGrid streams={streams} />
    </div>
  );
}

export default App;
