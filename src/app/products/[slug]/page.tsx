import { getT } from "@/lib/i18n/server";
import RelatedProducts from "@/components/RelatedProducts";
import SingleProduct from "@/components/SingleProduct";
import StateMessage from "@/components/StateMessage";
import fetchData from "@/lib/fetchDataFromApi";
import { ProductRailSkeleton } from "@/components/home/ProductRail";
import { Metadata } from "next";
import { Suspense } from "react";

type SingleProductPageProps = {
  params: Promise<{ slug: string }>;
};

const getProduct = async (slug: string): Promise<SingleProductType | null> => {
  try {
    const res = await fetchData.get(`/singleProduct/${encodeURIComponent(slug)}`);
    return res.data || null;
  } catch {
    // 404 / invalid id / service error: render the not-found state below.
    return null;
  }
};

export async function generateMetadata({
  params,
}: SingleProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  return {
    title: product ? `${product.title} | EasyShop` : "Product not found | EasyShop",
    description: product?.description,
  };
}

const SingleProductPage = async ({ params }: SingleProductPageProps) => {
  const t = await getT();
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return (
      <div className="es-container py-16">
        <StateMessage
          title={t("Product not found")}
          description={t("This product may have been removed or the link is incorrect.")}
          action={{ label: t("Browse all shops"), href: "/shops" }}
        />
      </div>
    );
  }

  return (
    <section className="single-product-page">
      <SingleProduct product={product} />
      <Suspense
        fallback={
          <ProductRailSkeleton
            id="related"
            eyebrow={t("More from this shop")}
            title={t("You may also like")}
            viewAllHref={`/shops/${product.shop_category}`}
          />
        }
      >
        <RelatedProducts
          shop_category={product.shop_category}
          excludeId={String(product._id)}
        />
      </Suspense>
    </section>
  );
};

export default SingleProductPage;
