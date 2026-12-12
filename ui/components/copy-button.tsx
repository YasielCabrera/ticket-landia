import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "../lib/utils.js";

/** How long a copy button shows its check before it shows Copy again. */
const COPIED_FOR_MS = 2000;

/** Each icon fades, shrinks and blurs out as the other comes in. */
const ICON_SWAP =
  "absolute size-3.5 transition-[opacity,scale,filter] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]";
const ICON_HIDDEN = "scale-50 opacity-0 blur-[2px]";

/**
 * Copies text to the clipboard. `copied` stays true for a moment after a
 * copy lands; a refused copy shows `failed` in a toast instead.
 */
export function useCopy(failed: string) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(resetTimer.current), []);
  const copy = (text: string) =>
    void navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        clearTimeout(resetTimer.current);
        resetTimer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS);
      },
      () => toast.error(failed),
    );
  return { copied, copy };
}

/** The Copy icon, which turns into a check while `copied`. */
export function CopyIcon(props: { copied: boolean }) {
  return (
    <span className="relative inline-flex size-3.5 shrink-0 items-center justify-center">
      <Copy
        aria-hidden
        className={cn(ICON_SWAP, props.copied && ICON_HIDDEN)}
      />
      <Check
        aria-hidden
        className={cn(ICON_SWAP, !props.copied && ICON_HIDDEN)}
      />
    </span>
  );
}
