"use client";

import React, { useState, useEffect } from "react";
import CodeEditor from "../../frontend/components/CodeEditor";
import VideoPlayer from "../../frontend/components/VideoPlayer";
import AIAssistant from "../../frontend/components/AIAssistant";
import SmartNotes from "../../frontend/components/SmartNotes";
import {
  getYouTubeVideoId,
  type VideoControls,
} from "../../frontend/utils/youtube";
import { exampleCode } from "../../frontend/constants/exampleCode";
import { languages } from "../../frontend/constants/languages";

const AppPage = () => {
  const [videoUrl, setVideoUrl] = useState("");
  const [videoControls, setVideoControls] = useState<VideoControls | null>(
    null,
  );
  const videoId = getYouTubeVideoId(videoUrl);
  const [language, setLanguage] = useState("javascript");
  const [initialLanguage, setInitialLanguage] = useState("javascript");
  const [code, setCode] = useState(exampleCode.javascript);
  const [output, setOutput] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get(
      "language",
    );
    const track = languages.find(({ id }) => id === requested);
    if (track) setInitialLanguage(track.id);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => {
      setIsDarkMode(root.classList.contains("dark"));
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const handleOutputChange = (newOutput: string) => {
    setOutput(newOutput);
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-6">
        <div className="mx-auto mb-6 max-w-[1920px] w-full">
          {/* Main Layout Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Left Column - Video and AI Assistant */}
            <div className="space-y-6">
              {/* Video Section */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 flex flex-col">
                <div className="mb-4">
                  <label className="block text-xl font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Video URL
                  </label>
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => {
                      if (getYouTubeVideoId(e.target.value) !== videoId)
                        setVideoControls(null);
                      setVideoUrl(e.target.value);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Enter YouTube URL"
                  />
                </div>
                <div className="w-full aspect-video flex-none mb-4">
                  <VideoPlayer
                    url={videoUrl}
                    onControlsChange={setVideoControls}
                  />
                </div>
              </div>

              {videoId && (
                <SmartNotes
                  key={videoId}
                  videoId={videoId}
                  controls={videoControls}
                />
              )}

              {/* AI Assistant Section - Now below video */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 flex flex-col">
                <AIAssistant
                  className="h-[600px]"
                  currentCode={code}
                  currentLanguage={language}
                  videoUrl={videoUrl}
                  videoTimestamp={0}
                />
              </div>
            </div>

            {/* Right Column - Code Editor */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 flex flex-col">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                Code Editor
              </h2>
              <div className="w-full flex-1 min-h-[800px]">
                <CodeEditor
                  key={initialLanguage}
                  initialLanguage={initialLanguage}
                  code={code}
                  setCode={setCode}
                  onLanguageChange={setLanguage}
                  onOutputChange={handleOutputChange}
                  isDarkMode={isDarkMode}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppPage;
