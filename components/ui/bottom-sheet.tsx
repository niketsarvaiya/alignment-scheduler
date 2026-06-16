"use client";
import { cn } from "@/lib/utils";
import { useEffect } from "react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  fullHeight?: boolean;
}

export function BottomSheet({ open, onClose, children, fullHeight }: BottomSheetProps) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity duration-300",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
      />
      <div
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl transition-transform duration-300",
          "shadow-[0_-4px_40px_rgba(0,0,0,0.12)]",
          fullHeight ? "top-16" : "",
          open ? "translate-y-0" : "translate-y-full"
        )}
        style={{ transitionTimingFunction: "cubic-bezier(0.32,0.72,0,1)" }}
      >
        <div className="flex justify-center pt-3">
          <div className="w-9 h-1 rounded-full bg-slate-200" />
        </div>
        <div className={cn("overflow-y-auto overscroll-contain", fullHeight ? "h-[calc(100%-20px)]" : "max-h-[90vh]")}>
          {children}
        </div>
      </div>
    </>
  );
}
