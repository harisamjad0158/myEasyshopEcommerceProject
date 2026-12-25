"use client";

import { useT } from "@/lib/i18n/client";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useRouter, useSearchParams } from "next/navigation";

type PaginationProps = {
  totalCount: number;
  currentPage?: number;
  totalPages?: number;
};

const Paginations = ({ totalCount, currentPage: initialPage, totalPages: propsTotalPages }: PaginationProps) => {
  const t = useT();
  const searchParams = useSearchParams();
  const router = useRouter();
  // Page state is derived from the URL (same rules as before, no effect needed).
  const pageParam = Number(searchParams.get("page"));
  const pageCount = pageParam || initialPage || 1;
  const pageBtns = 3;
  const endIndx = pageParam ? (pageParam >= pageBtns ? pageParam + 1 : pageBtns) : pageBtns;
  const startIndx = pageParam ? pageParam - 1 : 0;
  const pageNumber = propsTotalPages || Math.ceil(totalCount / 20);
  const pages = [];

  for (let i = 1; i <= pageNumber; i++) {
    pages.push(i);
  }

  const handlePageCount = (countBy: number) => {
    if (countBy === 1 && pageCount >= pageNumber) return;
    if (countBy === -1 && pageCount <= 1) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(pageCount + countBy));
    router.push(`?${params.toString()}`);
  };

  return (
    pageNumber > 1 && (
      <Pagination className="mt-10">
        <PaginationContent className="flex-wrap">
          <PaginationItem
            onClick={() => handlePageCount(-1)}
            className={`cursor-pointer ${
              1 >= pageCount ? "opacity-65 cursor-not-allowed" : ""
            }`}
          >
            <PaginationPrevious title={t("Prev")} />
          </PaginationItem>
          {pageBtns <= pageCount && pageBtns < pages.length && (
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
          )}
          {pages.slice(startIndx, endIndx).map((num) => (
            <PaginationItem key={num}>
              <PaginationLink
                isActive={num === pageCount}
                onClick={() => handlePageCount(num - pageCount)}
                className="cursor-pointer select-none"
              >
                {num}
              </PaginationLink>
            </PaginationItem>
          ))}
          {pages.length > pageBtns &&
            pages.length - 1 !== pageCount &&
            pages.length - 1 > pageCount && (
              <PaginationItem>
                <PaginationEllipsis />
              </PaginationItem>
            )}
          <PaginationItem
            title={t("Next")}
            onClick={() => handlePageCount(1)}
            className={`cursor-pointer ${
              pages.length === pageCount ? "opacity-65 cursor-not-allowed" : ""
            }`}
          >
            <PaginationNext />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    )
  );
};

export default Paginations;
