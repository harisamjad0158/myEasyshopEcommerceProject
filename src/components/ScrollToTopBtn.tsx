"use client";
import React, { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { BiArrowToTop } from "react-icons/bi";

const ScrollToTopBtn = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let prevScrollpos =
      window.scrollY ||
      document.body.scrollTop ||
      document.documentElement.scrollTop;
    const handleScroll = () => {
      const currentScrollPos =
        window.scrollY ||
        document.body.scrollTop ||
        document.documentElement.scrollTop;
      if (prevScrollpos > currentScrollPos) {
        setShow(currentScrollPos > 200);
      } else {
        setShow(false);
      }
      prevScrollpos = currentScrollPos;
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  //   scroll to top
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div
      className={`${
        show ? "visible opacity-100 right-5" : "invisible opacity-0 -right-14"
      } fixed bottom-36 z-30 md:bottom-40 transition-all duration-300 ease-in-out`}
    >
      <Button
        className="text-2xl w-12 h-12 p-0"
        variant={"rounded"}
        onClick={scrollToTop}
      >
        <BiArrowToTop />
      </Button>
    </div>
  );
};

export default ScrollToTopBtn;
