"use client";

import React, { useEffect, useRef } from "react";
import {
  getYouTubeVideoId,
  loadYouTubeApi,
  type VideoControls,
} from "../utils/youtube";

interface VideoPlayerProps {
  url: string;
  onControlsChange?: (controls: VideoControls | null) => void;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ url, onControlsChange }) => {
  const videoId = getYouTubeVideoId(url);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = host.current;
    if (!videoId || !container) return;
    let active = true;
    let player: { destroy: () => void } | undefined;
    const iframe = document.createElement("iframe");
    const params = new URLSearchParams({
      enablejsapi: "1",
      origin: window.location.origin,
      rel: "0",
      cc_load_policy: "1",
    });
    iframe.src = `https://www.youtube.com/embed/${videoId}?${params}`;
    iframe.title = "LearnFlow YouTube video player";
    iframe.className = "absolute inset-0 h-full w-full border-0";
    iframe.allow =
      "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    container.append(iframe);
    loadYouTubeApi()
      .then(({ Player }) => {
        if (!active) return;
        player = new Player(iframe, {
          events: {
            onReady: ({ target }) => {
              if (active) onControlsChange?.(target);
            },
          },
        });
      })
      .catch(() => {
        // The embedded video and manual timestamps still work without the API.
      });
    return () => {
      active = false;
      onControlsChange?.(null);
      player?.destroy();
      iframe.remove();
    };
  }, [videoId, onControlsChange]);

  return (
    <div className="w-full h-full relative bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden shadow-2xl">
      {videoId ? (
        <div ref={host} className="absolute inset-0" />
      ) : (
        // YouTube logo placeholder when no URL is entered
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-red-500 to-red-600 text-white">
          {/* YouTube Logo */}
          <div className="mb-4">
            <svg className="w-20 h-14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
          </div>

          {/* Text */}
          <h3 className="text-xl font-semibold mb-2">YouTube Video Player</h3>
          <p className="text-red-100 text-center text-sm px-4">
            Enter a YouTube URL above to start learning with
            <br />
            distraction-free video playback
          </p>

          {/* Decorative element */}
          <div className="mt-6 w-16 h-1 bg-white/30 rounded-full"></div>
        </div>
      )}

      {/* Learning optimization overlay */}
    </div>
  );
};

export default VideoPlayer;
