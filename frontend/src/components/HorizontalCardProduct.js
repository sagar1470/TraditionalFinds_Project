import React from 'react'
import useCategoryProducts from '../hooks/useCategoryProducts'
import ProductCardCompact from './ui/ProductCardCompact'
import ProductRail from './ui/ProductRail'
import SectionHeading from './ui/SectionHeading'

/** Compact cards are wide and short, so they need fewer per row than poster cards. */
const COMPACT_ITEM_WIDTH =
  'w-[calc(88%-0.5rem)] sm:w-[calc(60%-0.75rem)] lg:w-[calc(45%-0.75rem)] xl:w-[calc(33.333%-1rem)]'

const CompactSkeleton = () => (
  <div className="card flex h-32 overflow-hidden sm:h-36" aria-hidden="true">
    <div className="skeleton w-32 rounded-none sm:w-36" />
    <div className="flex flex-1 flex-col justify-between p-3">
      <div className="space-y-2">
        <div className="skeleton h-3.5 w-4/5" />
        <div className="skeleton h-3 w-1/3" />
      </div>
      <div className="flex items-end justify-between">
        <div className="skeleton h-4 w-20" />
        <div className="skeleton h-9 w-9 rounded-full" />
      </div>
    </div>
  </div>
)

/**
 * Quick-scan row of compact product cards for one category.
 *
 * The old version rendered thirteen skeletons, hard-coded a red gradient
 * heading unlike any other section, and kept both scroll arrows permanently
 * visible even at the ends of the list.
 */
const HorizontalCardProduct = ({ category, heading, subtitle }) => {
  const { products, loading } = useCategoryProducts(category)

  if (!loading && products.length === 0) return null

  return (
    <section aria-label={heading} className="py-10 md:py-12">
      <SectionHeading
        title={heading}
        subtitle={subtitle}
        actionLabel="View all"
        actionTo={`/product-category?category=${category}`}
      />

      <ProductRail ariaLabel={heading} itemClassName={COMPACT_ITEM_WIDTH}>
        {loading
          ? Array.from({ length: 4 }).map((_, index) => <CompactSkeleton key={index} />)
          : products.map((product) => (
              <ProductCardCompact key={product._id} product={product} />
            ))}
      </ProductRail>
    </section>
  )
}

export default HorizontalCardProduct
