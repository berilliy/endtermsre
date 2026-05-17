import { useEffect, useState } from "react";
import apiBaseUrl from "../tools/apiBaseUrl";

export default function MediaPlayer() {
  const [tracks, setTracks] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTracks = async () => {
      try {
        const res = await fetch(`${apiBaseUrl}/media/tracks`);
        if (!res.ok) {
          throw new Error("Unable to load tracks");
        }
        const data = await res.json();
        setTracks(data.tracks || []);
      } catch (err) {
        console.log(err);
        setError("Unable to load tracks");
      }
    };

    loadTracks();
  }, []);

  return (
    <section className="mediaPlayer">
      <h1>Listen Now</h1>
      <p className="mediaHint">
        Add audio files to the media folder to make them available here.
      </p>
      {error ? <p>{error}</p> : null}
      {tracks.length === 0 && !error ? (
        <p>No tracks found yet.</p>
      ) : (
        <div className="mediaTrackList">
          {tracks.map((track) => {
            const streamUrl = track.streamUrl.startsWith("http")
              ? track.streamUrl
              : `${apiBaseUrl}${track.streamUrl}`;
            return (
              <div className="mediaTrack" key={track.id}>
                <div className="mediaTrackInfo">
                  <p className="mediaTrackTitle">{track.title}</p>
                  <p className="mediaTrackFile">{track.fileName}</p>
                </div>
                <audio controls preload="none" src={streamUrl} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
