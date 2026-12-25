"use client";

import { stepIndex } from "@/lib/image-zoom";
import { useT } from "@/lib/i18n/client";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import React, { useEffect, useCallback, useState, useSyncExternalStore } from "react";
import { EmblaOptionsType } from "embla-carousel";
import useEmblaCarousel from "embla-carousel-react";
import dynamic from "next/dynamic";
import Image from "next/image";

// Only downloaded when a customer opens it.
const ImageViewer = dynamic(() => import("./ImageViewer"), { ssr: false });

type ProductImageSliderProps = {
  title: string;
  images: string[];
  options?: EmblaOptionsType;
};

type ThumbProps = {
  selected: boolean;
  index: number;
  onClick: () => void;
  img: string;
};

const Thumb: React.FC<ThumbProps> = (props) => {
  const t = useT();
  const { selected, index, onClick, img } = props;

  return (
    <div
      className={"embla-thumbs__slide".concat(
        selected ? " embla-thumbs__slide--selected" : ""
      )}
    >
      <button
        onClick={onClick}
        type="button"
        className="embla-thumbs__slide__number"
        aria-label={t("Show image {v}", { v: index + 1 })}
        aria-current={selected ? "true" : undefined}
      >
        <Image
          src={img}
          width={100}
          height={100}
          alt=""
          className="w-full h-full object-contain p-1"
        />
      </button>
    </div>
  );
};

/** Moves the magnified spot with the mouse (see .es-magnify in globals.css). */
const trackPointer = (event: React.PointerEvent<HTMLElement>) => {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${((event.clientX - rect.left) / rect.width) * 100}%`);
  event.currentTarget.style.setProperty("--my", `${((event.clientY - rect.top) / rect.height) * 100}%`);
};

const ZoomButton = ({ onOpen, children }: { onOpen: () => void; children: React.ReactNode }) => {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerMove={trackPointer}
      aria-label={t("Open image viewer")}
      aria-haspopup="dialog"
      className="es-magnify es-image-well relative block h-full w-full cursor-zoom-in overflow-hidden rounded-xl"
      data-testid="open-viewer"
    >
      {children}
      <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-card">
        <Expand className="h-4 w-4" aria-hidden="true" />
      </span>
    </button>
  );
};

const arrowClass =
  "absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-card hover:bg-secondary";

const ProductImageSlider: React.FC<ProductImageSliderProps> = (props) => {
  const t = useT();
  const { images, options, title } = props;
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const viewer = viewerIndex !== null && (
    <ImageViewer images={images} startIndex={viewerIndex} title={title} onClose={() => setViewerIndex(null)} />
  );
  const [emblaMainRef, emblaMainApi] = useEmblaCarousel(options);
  const [emblaThumbsRef, emblaThumbsApi] = useEmblaCarousel({
    containScroll: "keepSnaps",
    dragFree: true,
  });

  const onThumbClick = useCallback(
    (index: number) => {
      if (!emblaMainApi || !emblaThumbsApi) return;
      emblaMainApi.scrollTo(index);
    },
    [emblaMainApi, emblaThumbsApi]
  );

  // Selected slide comes from Embla (an external store).
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!emblaMainApi) return () => {};
      emblaMainApi.on("select", onChange);
      emblaMainApi.on("reInit", onChange);
      return () => {
        emblaMainApi.off("select", onChange);
        emblaMainApi.off("reInit", onChange);
      };
    },
    [emblaMainApi]
  );
  const selectedIndex = useSyncExternalStore(
    subscribe,
    () => emblaMainApi?.selectedScrollSnap() ?? 0,
    () => 0
  );

  // Keep the thumbnail strip in view of the selected slide.
  useEffect(() => {
    emblaThumbsApi?.scrollTo(selectedIndex);
  }, [emblaThumbsApi, selectedIndex]);

  return images.length > 1 ? (
    <div className="embla">
      <div className="relative">
      <div className="embla__viewport" ref={emblaMainRef}>
        <div className="embla__container">
          {images.map((img, index) => (
            <div className="embla__slide" key={index}>
              <div className="embla__slide__number">
                <ZoomButton onOpen={() => setViewerIndex(index)}>
                <Image
                  src={img}
                  width={600}
                  height={600}
                  priority={index === 0}
                  alt={t("Product image {v} of {length}", { v: index + 1, length: images.length })}
                  className="es-product-img h-full w-full object-contain"
                />
                </ZoomButton>
              </div>
            </div>
          ))}
        </div>
      </div>
      <button type="button" className={`${arrowClass} left-2`} aria-label={t("Previous image")} onClick={() => emblaMainApi?.scrollTo(stepIndex(selectedIndex, -1, images.length))}>
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <button type="button" className={`${arrowClass} right-2`} aria-label={t("Next image")} onClick={() => emblaMainApi?.scrollTo(stepIndex(selectedIndex, 1, images.length))}>
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
      </div>

      <div className="embla-thumbs">
        <div className="embla-thumbs__viewport" ref={emblaThumbsRef}>
          <div className="embla-thumbs__container">
            {images.map((img, index) => (
              <Thumb
                key={index}
                onClick={() => onThumbClick(index)}
                selected={index === selectedIndex}
                index={index}
                img={img}
              />
            ))}
          </div>
        </div>
      </div>
      {viewer}
    </div>
  ) : (
    <div className="relative mx-auto aspect-square w-full max-w-[520px]">
      <ZoomButton onOpen={() => setViewerIndex(0)}>
      <Image
        src={images[0]}
        fill
        priority
        sizes="(max-width: 768px) 90vw, 520px"
        alt={t("Product image")}
        className="es-product-img object-contain"
      />
      </ZoomButton>
      {viewer}
    </div>
  );
};

export default ProductImageSlider;
