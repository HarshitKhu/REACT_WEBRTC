import VideoTile from "./VideoTile";
import "../style/videogrid.css";

export default function VideoGrid({ streams }) {

  const getGridColumns = (count) => {
  if (count === 1) return "1fr";
  if (count === 2) return "1fr 1fr";
  if (count <= 4) return "1fr 1fr";
  if (count <= 6) return "1fr 1fr 1fr";
  return "repeat(4, 1fr)";
};

  return (
    <div
      className="video-grid"
      style={{
        gridTemplateColumns: getGridColumns(streams.length)
      }}
    >
      {streams.map(({ id, stream, isLocal }) => {
        if (!stream) {
          console.log(`[VideoGrid] Stream with id ${id} is undefined, skipping.`);
          return null;
        }
        return (
          <VideoTile
            key={id}
            stream={stream}
            muted={isLocal}
          />
        );
      })}
    </div>
  );
}

