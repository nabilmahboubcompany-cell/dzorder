import ProductReviews from "@/components/shop/ProductReviews";
import SectionHeading from "@/components/shop/SectionHeading";

export default function ReviewsSection({ section, store, theme, ctx = {} }) {
  const { product, reviews = [], rating_average = 0, rating_count = 0 } = ctx;
  if (!product) return null;

  return (
    <section className="pt-8">
      {section.values?.title ? <SectionHeading title={section.values.title} theme={theme} /> : null}
      <ProductReviews
        store={store}
        product={product}
        reviews={reviews}
        ratingAverage={rating_average}
        ratingCount={rating_count}
      />
    </section>
  );
}