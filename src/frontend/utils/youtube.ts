export function getYouTubeVideoId(input: string): string | null {
  try {
    const text = input.trim();
    const url = new URL(text.includes("://") ? text : `https://${text}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const path = url.pathname.split("/").filter(Boolean);
    let id: string | null = null;
    if (url.hostname === "youtu.be") id = path[0];
    if (
      [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "www.youtube-nocookie.com",
      ].includes(url.hostname)
    ) {
      id =
        path[0] === "watch"
          ? url.searchParams.get("v")
          : ["embed", "shorts", "live", "v"].includes(path[0])
            ? path[1]
            : null;
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export type VideoControls = {
  getCurrentTime: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
};

type YouTubePlayer = VideoControls & { destroy: () => void };
type YouTubeWindow = Window & {
  YT?: {
    Player: new (
      iframe: HTMLIFrameElement,
      options: {
        events: { onReady: (event: { target: YouTubePlayer }) => void };
      },
    ) => YouTubePlayer;
  };
  onYouTubeIframeAPIReady?: () => void;
};

let apiPromise: Promise<NonNullable<YouTubeWindow["YT"]>> | undefined;

export function loadYouTubeApi() {
  const browser = window as YouTubeWindow;
  if (browser.YT?.Player) return Promise.resolve(browser.YT);
  if (!apiPromise) {
    apiPromise = new Promise<NonNullable<YouTubeWindow["YT"]>>(
      (resolve, reject) => {
        const previous = browser.onYouTubeIframeAPIReady;
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        const fail = () => {
          window.clearTimeout(timeout);
          browser.onYouTubeIframeAPIReady = previous;
          script.remove();
          reject(new Error("YouTube player controls are unavailable."));
        };
        const timeout = window.setTimeout(fail, 15000);
        browser.onYouTubeIframeAPIReady = () => {
          if (!browser.YT?.Player) return;
          window.clearTimeout(timeout);
          browser.onYouTubeIframeAPIReady = previous;
          resolve(browser.YT);
          previous?.();
        };
        script.onerror = fail;
        document.head.append(script);
      },
    ).catch((error) => {
      apiPromise = undefined;
      throw error;
    });
  }
  return apiPromise;
}
