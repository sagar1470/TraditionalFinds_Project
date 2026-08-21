import React from 'react'
import useCategoryProducts from '../hooks/useCategoryProducts'
import ProductGrid from './ui/ProductGrid'
import SectionHeading from './ui/SectionHeading'

/**
 * "More like this" grid shown under a product's details.
 *
 * Excluding the product you're currently viewing matters here — the old version
 * recommended the same item back to you, which looks broken.
 */
const RecommandedProduct = ({ category, heading = 'You may also like', currentProductId }) => {
  const { products, loading } = useCategoryProducts(category)

  const suggestions = products.filter((product) => product._id !== currentProductId)

  if (!loading && suggestions.length === 0) return null

  return (
    <section aria-label={heading}>
      <SectionHeading
        title={heading}
        actionLabel="View all"
        actionTo={`/product-category?category=${category}`}
      />

      <ProductGrid products={suggestions.slice(0, 10)} loading={loading} skeletonCount={5} />
    </section>
  )
}

export default RecommandedProduct
