import React, { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FiSearch } from 'react-icons/fi'

import SummaryApi from '../common'
import ProductGrid from '../components/ui/ProductGrid'
import EmptyState from '../components/ui/EmptyState'

const SearchProduct = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const location = useLocation()

  const query = useMemo(
    () => new URLSearchParams(location.search).get('q') || '',
    [location.search]
  )

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    const fetchProducts = async () => {
      try {
        const response = await fetch(SummaryApi.SearchProduct.url + location.search)
        const result = await response.json()
        if (!cancelled) setData(Array.isArray(result?.data) ? result.data : [])
      } catch (error) {
        if (!cancelled) setData([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchProducts()
    return () => {
      cancelled = true
    }
  }, [location.search])

  return (
    <div className="container-page py-8 md:py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950 md:text-3xl">
          {query ? (
            <>
              Results for <span className="text-clay-700">“{query}”</span>
            </>
          ) : (
            'Search'
          )}
        </h1>

        {/* aria-live so screen readers hear the count update as results load */}
        <p className="mt-2 text-sm text-ink-600" aria-live="polite">
          {loading
            ? 'Searching…'
            : `${data.length} ${data.length === 1 ? 'product' : 'products'} found`}
        </p>
      </header>

      {loading && <ProductGrid loading skeletonCount={8} />}

      {!loading && data.length > 0 && <ProductGrid products={data} />}

      {!loading && data.length === 0 && (
        <EmptyState
          icon={FiSearch}
          title={query ? `No matches for “${query}”` : 'Search our collection'}
          description={
            query
              ? 'Try a shorter or more general term — for example “basket” instead of “bamboo storage basket”. You can also browse by category.'
              : 'Enter a craft, material or region in the search bar above, or browse the full catalogue.'
          }
          actionLabel="Browse all categories"
          actionTo="/product-category"
        />
      )}
    </div>
  )
}

export default SearchProduct
