import { describe, expect, it } from "vitest";
import { getYouTubeEmbedUrl } from "./youtube";

describe("getYouTubeEmbedUrl", () => {
  it("supports standard YouTube and shortened links", () => {
    expect(
      getYouTubeEmbedUrl("https://www.youtube.com/watch?v=M7lc1UVf-VE"),
    ).toBe("https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0");
    expect(getYouTubeEmbedUrl("https://youtu.be/M7lc1UVf-VE")).toBe(
      "https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0",
    );
  });

  it.each([
    "https://youtube.com.evil.example/watch?v=M7lc1UVf-VE",
    "http://www.youtube.com/watch?v=M7lc1UVf-VE",
    "https://www.youtube.com/watch?v=not-a-valid-id",
    "not a URL",
  ])("rejects unsupported video URLs: %s", (url) => {
    expect(getYouTubeEmbedUrl(url)).toBeNull();
  });
});
