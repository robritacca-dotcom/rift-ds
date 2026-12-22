/**
 * The site's shader loader over a live preview: the shimmer the background
 * band wears while its shader compiles (`.blur-shimmer` in globals.css),
 * drawn over a frame until the page inside has loaded, then faded away. The
 * host is a positioned box that clips.
 */
export function FrameShimmer({ loading }: { loading: boolean }) {
  return <span className="blur-shimmer" data-loading={loading} aria-hidden="true" />;
}
