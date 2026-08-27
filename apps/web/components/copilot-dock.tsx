"use client";

import { useId, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CopilotChat } from "@/components/copilot-chat";

export function CopilotDock({ hidden }: { hidden?: boolean }) {
  const pathname = usePathname() ?? "";
  const searchParams = useSearchParams();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const path = pathname.replace(/\/observatory$/, "") || pathname;
  const url = searchParams.get("url") ?? undefined;
  const context = { path: path || "/", url: url ?? undefined };

  if (hidden) return null;

  function openDock() {
    dialogRef.current?.showModal();
  }

  function closeDock() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        type="button"
        className="fixed bottom-6 right-6 z-40 flex h-11 cursor-pointer items-center gap-2 rounded-md bg-evaluate px-4 text-sm font-semibold text-black"
        onClick={openDock}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path
            d="M3 3.5h10A1.5 1.5 0 0 1 14.5 5v5A1.5 1.5 0 0 1 13 11.5H8l-3.5 2v-2H3A1.5 1.5 0 0 1 1.5 10V5A1.5 1.5 0 0 1 3 3.5Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </svg>
        Ask copilot
      </button>
      <dialog ref={dialogRef} className="copilot-dock" aria-labelledby={titleId}>
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <h2 id={titleId} className="text-balance text-base font-semibold">
                Copilot
              </h2>
              <p className="mt-1 text-pretty text-xs text-muted">
                Notes travel with every analysis. Ask, or add / edit / remove notes from here.
              </p>
            </div>
            <button
              type="button"
              className="h-11 cursor-pointer rounded-md border border-line px-3 text-sm text-muted hover:text-white"
              onClick={closeDock}
            >
              Close
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col p-4">
            <CopilotChat context={context} variant="dock" inputId="copilot-dock-q" />
          </div>
        </div>
      </dialog>
    </>
  );
}
