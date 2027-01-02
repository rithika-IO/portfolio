"use client";

import { transmit } from "@/components/contact/transmit";
import { LORE } from "@/content/lore";
import { openHelper } from "./openHelper";

/** In Contact. The transmitter sends, and the helper in the corner opens. */
export default function OpenHelperButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={({ currentTarget }) => {
        transmit(currentTarget, "cyan");
        openHelper();
      }}
      className={`rounded-xs bg-red px-5 py-3 font-display text-xl leading-none tracking-wide text-void transition-colors hover:bg-bone focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone noscript:hidden ${className}`.trim()}
    >
      {LORE.helper}
    </button>
  );
}
