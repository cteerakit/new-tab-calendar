import { useEffect, useRef, useState } from "react";

import type { FeedbackUser } from "@/lib/feedback";
import type { Theme } from "@/lib/storage";

const SHIPPED_ORIGIN = "https://shipped.tools";
const FEEDBACK_URL = `${SHIPPED_ORIGIN}/feedback-widget/0fAe3h33-hIt`;
const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");

export function useFeedbackWidget(user: FeedbackUser | null, theme: Theme) {
  const frame = useRef<HTMLIFrameElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [frameUrl, setFrameUrl] = useState<string>();

  useEffect(() => {
    function sendTheme() {
      const resolvedTheme = theme === "system" ? (darkScheme.matches ? "dark" : "light") : theme;
      frame.current?.contentWindow?.postMessage(
        { type: "shipped-feedback:theme", theme: resolvedTheme },
        SHIPPED_ORIGIN
      );
    }

    function sendUser() {
      frame.current?.contentWindow?.postMessage(
        { type: "shipped-feedback:user", user },
        SHIPPED_ORIGIN
      );
    }

    function receiveMessage(event: MessageEvent) {
      if (event.origin !== SHIPPED_ORIGIN || event.source !== frame.current?.contentWindow) return;
      if (event.data === "shipped-feedback:ready") {
        sendTheme();
        sendUser();
      } else if (event.data === "shipped-feedback:close") {
        dialog.current?.close();
      }
    }

    window.addEventListener("message", receiveMessage);
    if (theme === "system") darkScheme.addEventListener("change", sendTheme);
    sendTheme();
    sendUser();
    return () => {
      window.removeEventListener("message", receiveMessage);
      darkScheme.removeEventListener("change", sendTheme);
    };
  }, [user, theme]);

  function openFeedback() {
    if (!dialog.current || dialog.current.open) return;
    const resolvedTheme = theme === "system" ? (darkScheme.matches ? "dark" : "light") : theme;
    setFrameUrl((current) => current ?? `${FEEDBACK_URL}?theme=${resolvedTheme}`);
    dialog.current.showModal();
  }

  return {
    openFeedback,
    widget: (
      <dialog
        ref={dialog}
        aria-label="Send feedback"
        className="fixed inset-0 m-auto h-[min(700px,calc(100dvh-2rem))] w-[min(440px,calc(100dvw-2rem))] overflow-hidden rounded-2xl border bg-background p-0 shadow-xl backdrop:bg-black/40"
        onKeyDown={(event) => {
          if (event.key === "Escape") event.stopPropagation();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {frameUrl && (
          <iframe
            ref={frame}
            src={frameUrl}
            title="Send feedback"
            referrerPolicy="no-referrer"
            className="block size-full border-0"
          />
        )}
      </dialog>
    )
  };
}
