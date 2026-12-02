import { getYouTubeEmbedUrl } from "@/lib/youtube";

export default function YouTubeEmbed({ url }: { url: string | null }) {
  const embedUrl = getYouTubeEmbedUrl(url);

  if (!embedUrl) {
    return (
      <div className="flex aspect-video items-center justify-center rounded-xl border border-[var(--border)] bg-slate-100 px-6 text-center text-sm text-[var(--text-secondary)]">
        Video unavailable. This lesson does not have a supported YouTube video.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-black">
      <iframe
        src={embedUrl}
        title="Lesson video"
        className="aspect-video w-full"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
}
