"use client";

import { useT } from "@/lib/i18n/client";
import React from "react";
import { Button } from "../ui/button";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const ClearFilter = () => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const visible = searchParams.toString() !== "";

  const handleClear = () => {
    router.push(pathname);
  };

  return (
    <>
      {visible && (
        <Button type="button" variant="outline" onClick={handleClear}>
          {t("Clear Filter")}
        </Button>
      )}
    </>
  );
};

export default ClearFilter;
