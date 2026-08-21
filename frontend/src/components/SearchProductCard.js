import React from 'react'
import ProductGrid from './ui/ProductGrid'

/**
 * Thin wrapper kept so existing callers (SearchProduct, CategoryProduct) don't
 * need to change their imports. All the layout now lives in ProductGrid.
 */
const SearchProductCard = ({ loading = false, data = [] }) => (
  <ProductGrid products={data} loading={loading} skeletonCount={8} />
)

export default SearchProductCard
