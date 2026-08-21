import React from 'react'
import useCategoryProducts from '../hooks/useCategoryProducts'
import ProductCard from './ui/ProductCard'
import ProductCardSkeleton from './ui/ProductCardSkeleton'
import ProductRail from './ui/ProductRail'
import SectionHeading from './ui/SectionHeading'

/**
 * A titled, horizontally scrollable rail of product cards for one category.
 *
 * The card markup, loading skeleton and scroll behaviour all live in shared
 * components now, so this file only decides *what* to show.
 *
 * Renders nothing when a category has no products — the old version left an
 * orphaned heading and an empty scroll area behind.
 */
const VerticalCardProduct = ({ category, heading, subtitle }) => {
  const { products, loading } = useCategoryProducts(category)

  if (!loading && products.length === 0) return null

  return (
    <section aria-label={heading}>
      <SectionHeading
        title={heading}
        subtitle={subtitle}
        actionLabel="View all"
        actionTo={`/product-category?category=${category}`}
      />

      <ProductRail ariaLabel={heading}>
        {loading
          ? Array.from({ length: 4 }).map((_, index) => <ProductCardSkeleton key={index} />)
          : products.map((product) => <ProductCard key={product._id} product={product} />)}
      </ProductRail>
    </section>
  )
}

export default VerticalCardProduct
