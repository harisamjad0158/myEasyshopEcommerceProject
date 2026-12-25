import CategoryGrid from "@/components/home/CategoryGrid";
import HomeHero from "@/components/home/HomeHero";
import HowToOrder from "@/components/home/HowToOrder";
import MostSelling, { MostSellingSkeleton } from "@/components/home/MostSelling";
import { Suspense } from "react";

export default function Home() {
  return (
    <>
      <HomeHero />
      <HowToOrder />
      <CategoryGrid />
      <Suspense fallback={<MostSellingSkeleton />}>
        <MostSelling />
      </Suspense>
    </>
  );
}
