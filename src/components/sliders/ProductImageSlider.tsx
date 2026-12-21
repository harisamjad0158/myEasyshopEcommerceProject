"use client";

import React, { useState, useEffect, useCallback } from "react";
import { EmblaOptionsType } from "embla-carousel";
import useEmblaCarousel from "embla-carousel-react";
import Image from "next/image";

type ProductImageSliderProps = {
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
        aria-label={`Show image ${index + 1}`}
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

const ProductImageSlider: React.FC<ProductImageSliderProps> = (props) => {
  const { images, options } = props;
  const [selectedIndex, setSelectedIndex] = useState(0);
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

  const onSelect = useCallback(() => {
    if (!emblaMainApi || !emblaThumbsApi) return;
    setSelectedIndex(emblaMainApi.selectedScrollSnap());
    emblaThumbsApi.scrollTo(emblaMainApi.selectedScrollSnap());
  }, [emblaMainApi, emblaThumbsApi, setSelectedIndex]);

  useEffect(() => {
    if (!emblaMainApi) return;
    onSelect();
    emblaMainApi.on("select", onSelect);
    emblaMainApi.on("reInit", onSelect);
  }, [emblaMainApi, onSelect]);

  return images.length > 1 ? (
    <div className="embla">
      <div className="embla__viewport" ref={emblaMainRef}>
        <div className="embla__container">
          {images.map((img, index) => (
            <div className="embla__slide" key={index}>
              <div className="embla__slide__number">
                <Image
                  src={img}
                  width={600}
                  height={600}
                  priority={index === 0}
                  alt={`Product image ${index + 1} of ${images.length}`}
                  className="es-product-img h-full w-full object-contain"
                />
              </div>
            </div>
          ))}
        </div>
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
    </div>
  ) : (
    <div className="relative mx-auto aspect-square w-full max-w-[520px]">
      <Image
        src={images[0]}
        fill
        priority
        sizes="(max-width: 768px) 90vw, 520px"
        alt="Product image"
        className="es-product-img object-contain"
      />
    </div>
  );
};

export default ProductImageSlider;
