import React from 'react'

/**
 * Loading placeholder that mirrors ProductCard's proportions, so content doesn't
 * jump when the real data arrives.
 */
const ProductCardSkeleton = ({ className = '' }) => (
  <div
    className={`card flex h-full flex-col overflow-hidden ${className}`}
    aria-hidden="true"
  >
    <div className="skeleton aspect-[4/3] rounded-none" />
    <div className="flex flex-1 flex-col gap-2 p-4">
      <div className="skeleton h-4 w-4/5" />
      <div className="skeleton h-3 w-1/2" />
      <div className="skeleton h-3 w-1/3" />
      <div className="mt-auto space-y-3 pt-4">
        <div className="skeleton h-5 w-2/5" />
        <div className="skeleton h-10 w-full rounded-full" />
      </div>
    </div>
  </div>
)

export const ProductCardSkeletonGrid = ({ count = 4, className = '' }) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} className={className} />
    ))}
  </>
)

export default ProductCardSkeleton
