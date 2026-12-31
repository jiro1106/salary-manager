import { useEffect, useState } from "react";
import type { CSSProperties } from "react";

/**
 * The small label over an icon-only control while it is hovered, or focused
 * from the keyboard. Rendered once, beside the app: any element with a
 * `data-hint` gets one. Fixed to the screen, so a scrolling dialog can't clip
 * it. Hidden from screen readers, since those controls already have a name.
 */
export default function Hints() {
  const [hint, setHint] = useState<{ text: string; style: CSSProperties } | null>(null);

  useEffect(() => {
    const show = (event: Event) => {
      const target = (event.target as Element).closest<HTMLElement>("[data-hint]");
      if (!target) return setHint(null);
      const box = target.getBoundingClientRect();
      // 72px is half the longest hint plus a margin, so none runs off the side.
      const left = `clamp(72px, ${box.left + box.width / 2}px, calc(100vw - 72px))`;
      setHint({
        text: target.dataset.hint!,
        // Above, unless the top of the screen is in the way.
        style: box.top < 40 ? { left, top: box.bottom + 4 } : { left, bottom: `calc(100vh - ${box.top - 4}px)` },
      });
    };
    const onPointerOver = (event: PointerEvent) => {
      // A tap has no hover to end it, so the hint would stay on screen.
      if (event.pointerType !== "touch") show(event);
    };
    const onFocusIn = (event: FocusEvent) => {
      if ((event.target as Element).matches(":focus-visible")) show(event);
    };
    const hide = () => setHint(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };

    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", hide);
    document.addEventListener("click", hide);
    document.addEventListener("scroll", hide, true);
    document.addEventListener("keydown", onKeyDown);
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("click", hide);
      document.removeEventListener("scroll", hide, true);
      document.removeEventListener("keydown", onKeyDown);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);

  if (!hint) return null;
  return (
    <span
      aria-hidden="true"
      style={hint.style}
      className="pointer-events-none fixed z-[60] -translate-x-1/2 whitespace-nowrap rounded-control bg-ink px-2.5 py-1 text-[0.75rem] leading-normal font-semibold text-page"
    >
      {hint.text}
    </span>
  );
}
