const allowedHosts = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;

export const getYouTubeEmbedUrl = (
  value: string | null | undefined,
): string | null => {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !allowedHosts.has(url.hostname)) {
      return null;
    }

    const pathParts = url.pathname.split("/").filter(Boolean);
    const videoId =
      url.hostname === "youtu.be"
        ? pathParts[0]
        : url.searchParams.get("v") ??
          (["embed", "shorts"].includes(pathParts[0] ?? "")
            ? pathParts[1]
            : null);

    if (!videoId || !videoIdPattern.test(videoId)) return null;
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
  } catch {
    return null;
  }
};
