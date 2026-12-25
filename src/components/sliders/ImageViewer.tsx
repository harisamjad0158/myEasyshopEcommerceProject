"use client";

import {
  CLICK_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
  RESET_VIEW,
  ZOOM_STEP,
  clampView,
  distance,
  stepIndex,
  zoomAt,
  type Point,
  type ZoomView,
} from "@/lib/image-zoom";
import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

type ImageViewerProps = {
  images: string[];
  startIndex: number;
  title: string;
  onClose: () => void;
};

const TAP_DISTANCE = 6;
const SWIPE_DISTANCE = 50;

const controlClass =
  "flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-900 shadow-card transition-colors hover:bg-gray-100 disabled:opacity-40";

/**
 * Full-screen product image viewer: buttons, wheel, click, pinch and keyboard
 * zoom, drag to pan, swipe between images. A native modal dialog provides the
 * focus trap and Escape.
 */
const ImageViewer = ({ images, startIndex, title, onClose }: ImageViewerProps) => {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef({ start: { x: 0, y: 0 }, moved: false, pinched: false });
  const [index, setIndex] = useState(startIndex);
  const [view, setView] = useState<ZoomView>(RESET_VIEW);

  const box = () => {
    const rect = stageRef.current?.getBoundingClientRect();
    return { width: rect?.width ?? 1, height: rect?.height ?? 1 };
  };
  const fromCentre = (clientX: number, clientY: number): Point => {
    const rect = stageRef.current!.getBoundingClientRect();
    return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 };
  };

  const zoomBy = (factor: number) =>
    setView((v) => zoomAt(v, v.scale * factor, { x: 0, y: 0 }, box()));

  const show = useCallback((next: number) => {
    setIndex(next);
    setView(RESET_VIEW);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
    };
  }, []);

  // React registers wheel listeners as passive, so this one is added by hand.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const point = fromCentre(event.clientX, event.clientY);
      setView((v) => zoomAt(v, v.scale * Math.exp(-event.deltaY * 0.002), point, box()));
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight" && images.length > 1) show(stepIndex(index, 1, images.length));
    else if (event.key === "ArrowLeft" && images.length > 1) show(stepIndex(index, -1, images.length));
    else if (event.key === "+" || event.key === "=") zoomBy(ZOOM_STEP);
    else if (event.key === "-") zoomBy(1 / ZOOM_STEP);
    else if (event.key === "0") setView(RESET_VIEW);
    else return;
    event.preventDefault();
  };

  const onPointerDown = (event: React.PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = { x: event.clientX, y: event.clientY };
    if (pointers.current.size === 0) gesture.current = { start: point, moved: false, pinched: false };
    pointers.current.set(event.pointerId, point);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.clientX, y: event.clientY };
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, current);

    if (other) {
      gesture.current.pinched = true;
      const ratio = distance(current, other) / Math.max(1, distance(previous, other));
      const centre = fromCentre((current.x + other.x) / 2, (current.y + other.y) / 2);
      setView((v) => zoomAt(v, v.scale * ratio, centre, box()));
      return;
    }
    if (distance(current, gesture.current.start) > TAP_DISTANCE) gesture.current.moved = true;
    setView((v) =>
      v.scale > MIN_ZOOM
        ? clampView({ ...v, x: v.x + current.x - previous.x, y: v.y + current.y - previous.y }, box())
        : v
    );
  };

  const onPointerUp = (event: React.PointerEvent) => {
    if (!pointers.current.delete(event.pointerId) || pointers.current.size > 0) return;
    const { start, moved, pinched } = gesture.current;
    if (pinched || event.type === "pointercancel") return;
    if (!moved) {
      const point = fromCentre(event.clientX, event.clientY);
      setView((v) => (v.scale > MIN_ZOOM ? RESET_VIEW : zoomAt(v, CLICK_ZOOM, point, box())));
      return;
    }
    const dx = event.clientX - start.x;
    if (view.scale === MIN_ZOOM && images.length > 1 && Math.abs(dx) > SWIPE_DISTANCE) {
      show(stepIndex(index, dx < 0 ? 1 : -1, images.length));
    }
  };

  const zoomed = view.scale > MIN_ZOOM;

  return (
    <dialog
      ref={dialogRef}
      aria-label={t("Image viewer: {title}", { title })}
      onClose={onClose}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0 text-gray-900"
      data-testid="image-viewer"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 p-3">
          <p className="min-w-0 truncate text-sm font-medium" role="status">
            {images.length > 1 && t("Image {v} of {length}", { v: index + 1, length: images.length })}{" "}
            <span data-testid="zoom-level">{Math.round(view.scale * 100)}%</span>
          </p>
          <div className="flex shrink-0 gap-2">
            <button type="button" className={controlClass} aria-label={t("Zoom out")} disabled={!zoomed} onClick={() => zoomBy(1 / ZOOM_STEP)}>
              <ZoomOut className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" className={controlClass} aria-label={t("Reset zoom")} disabled={!zoomed} onClick={() => setView(RESET_VIEW)}>
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" className={controlClass} aria-label={t("Zoom in")} disabled={view.scale >= MAX_ZOOM} onClick={() => zoomBy(ZOOM_STEP)}>
              <ZoomIn className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" className={controlClass} aria-label={t("Close image viewer")} onClick={() => dialogRef.current?.close()}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            ref={stageRef}
            className={cn("absolute inset-0 touch-none select-none overflow-hidden", zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            data-testid="viewer-stage"
          >
            <Image
              key={images[index]}
              src={images[index]}
              alt={title}
              fill
              sizes="100vw"
              draggable={false}
              className="object-contain p-4"
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
            />
          </div>
          {images.length > 1 && (
            <>
              <button type="button" className={cn(controlClass, "absolute left-3 top-1/2 -translate-y-1/2")} aria-label={t("Previous image")} onClick={() => show(stepIndex(index, -1, images.length))}>
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" className={cn(controlClass, "absolute right-3 top-1/2 -translate-y-1/2")} aria-label={t("Next image")} onClick={() => show(stepIndex(index, 1, images.length))}>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {images.length > 1 && (
          <ul className="flex justify-center gap-2 overflow-x-auto p-3">
            {images.map((src, i) => (
              <li key={src}>
                <button
                  type="button"
                  aria-label={t("Show image {v}", { v: i + 1 })}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => show(i)}
                  className={cn("block h-16 w-16 rounded-lg border-2 p-1", i === index ? "border-primary" : "border-gray-200")}
                >
                  <Image src={src} alt="" width={64} height={64} className="h-full w-full object-contain" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
};

export default ImageViewer;
