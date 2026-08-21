import React from 'react'
import ProductCard from './ProductCard'
import ProductCardSkeleton from './ProductCardSkeleton'

/**
 * Responsive product grid for search results, category results and
 * recommendations.
 *
 * Replaces the `grid-cols-[repeat(auto-fit,minmax(300px,300px))] justify-between
 * overflow-x-scroll` construction the old listing components shared, which
 * produced uneven gaps and a horizontally scrolling grid on narrow screens.
 */
/* Column presets rather than a caller-supplied override: two competing
   `lg:grid-cols-*` utilities in the same class list resolve by stylesheet
   order, not by which one is written last, so overriding from outside is
   unreliable. `withSidebar` is for listings that sit beside a filter rail. */
const COLUMN_PRESETS = {
  default: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  withSidebar: 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4',
}

const ProductGrid = ({
  products = [],
  loading = false,
  skeletonCount = 8,
  columns = 'default',
  className = '',
}) => (
  <div
    className={`grid gap-4 md:gap-6 ${COLUMN_PRESETS[columns] || COLUMN_PRESETS.default} ${className}`}
  >
    {loading
      ? Array.from({ length: skeletonCount }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))
      : products.map((product) => <ProductCard key={product._id} product={product} />)}
  </div>
)

export default ProductGrid
