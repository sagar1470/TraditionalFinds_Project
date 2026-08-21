import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { FiPackage, FiPlus, FiSearch, FiX } from 'react-icons/fi'

import SummaryApi from '../common/index.js'
import productCategory from '../helpers/productCategory.js'
import UploadProduct from '../components/UploadProduct.js'
import AdminProductCard from '../components/AdminProductCard.js'
import EmptyState from '../components/ui/EmptyState.js'
import PageHeader from '../components/ui/PageHeader.js'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'price-low', label: 'Price (low to high)' },
  { value: 'price-high', label: 'Price (high to low)' },
]

const GRID_CLASS =
  'grid grid-cols-1 gap-4 xs:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'

/* Small read-only figures derived from the products already on screen — no
   extra requests, and every number maps to a real schema field. "Missing
   image" is included because a listing with no photo renders as a grey
   placeholder on the storefront, and that is worth spotting from here. */
const SummaryTile = ({ label, value }) => (
  <div className="rounded-xl border border-ink-200/70 bg-white px-4 py-3">
    <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">{label}</dt>
    <dd className="mt-1 text-xl font-bold leading-none text-ink-950">{value}</dd>
  </div>
)

const AllProduct = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [openUpload, setOpenUpload] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('newest')

  const fetchAllProducts = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch(SummaryApi.allProduct.url, {
        method: SummaryApi.allProduct.method,
      })
      const result = await response.json()
      setProducts(Array.isArray(result?.data) ? result.data : [])
    } catch (error) {
      toast.error('Could not load products')
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAllProducts()
  }, [fetchAllProducts])

  const summary = useMemo(() => {
    const categories = new Set()
    let discounted = 0
    let missingImage = 0

    products.forEach((product) => {
      if (product?.category) categories.add(product.category)

      const price = Number(product?.price) || 0
      const sellingPrice = Number(product?.sellingPrice) || 0
      if (sellingPrice > 0 && price > sellingPrice) discounted += 1

      if (!product?.productImage?.length) missingImage += 1
    })

    return { categories: categories.size, discounted, missingImage }
  }, [products])

  const visibleProducts = useMemo(() => {
    const term = query.trim().toLowerCase()

    const matched = products.filter((product) => {
      const matchesCategory = !category || product?.category === category
      const matchesTerm =
        !term ||
        product?.productName?.toLowerCase().includes(term) ||
        product?.shopName?.toLowerCase().includes(term) ||
        product?.sellerName?.toLowerCase().includes(term)
      return matchesCategory && matchesTerm
    })

    const sellingPriceOf = (product) => Number(product?.sellingPrice) || 0
    const createdAtOf = (product) => new Date(product?.createdAt || 0).getTime()

    // Copy first: Array.prototype.sort mutates, and `products` is state.
    return [...matched].sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return createdAtOf(a) - createdAtOf(b)
        case 'name':
          return (a?.productName || '').localeCompare(b?.productName || '')
        case 'price-low':
          return sellingPriceOf(a) - sellingPriceOf(b)
        case 'price-high':
          return sellingPriceOf(b) - sellingPriceOf(a)
        default:
          return createdAtOf(b) - createdAtOf(a)
      }
    })
  }, [products, query, category, sort])

  const isFiltering = Boolean(query.trim() || category)

  const clearFilters = () => {
    setQuery('')
    setCategory('')
  }

  const hasProducts = products.length > 0

  return (
    <div>
      <PageHeader
        title="Products"
        description="Everything listed on the storefront. Select a product to edit its details."
        meta={loading ? undefined : `${products.length} listed`}
        actions={
          <button type="button" onClick={() => setOpenUpload(true)} className="btn-primary">
            <FiPlus className="h-4 w-4" aria-hidden="true" />
            Add product
          </button>
        }
      />

      {!loading && hasProducts && (
        <>
          <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryTile label="Products" value={products.length} />
            <SummaryTile label="Categories" value={summary.categories} />
            <SummaryTile label="On discount" value={summary.discounted} />
            <SummaryTile label="Missing image" value={summary.missingImage} />
          </dl>

          {/* Search, category and sort grouped into one toolbar so the controls
              read as a single unit instead of floating loose above the grid. */}
          <div className="card mb-5 p-3 sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative lg:flex-1">
                <label htmlFor="product-search" className="sr-only">
                  Search products
                </label>
                <FiSearch
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                  aria-hidden="true"
                />
                <input
                  id="product-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by product, shop or seller"
                  className="input pl-10 pr-10"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
                  >
                    <FiX className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[26rem]">
                <div>
                  <label htmlFor="product-category-filter" className="sr-only">
                    Filter by category
                  </label>
                  <select
                    id="product-category-filter"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="input"
                  >
                    <option value="">All categories</option>
                    {productCategory.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="product-sort" className="sr-only">
                    Sort products
                  </label>
                  <select
                    id="product-sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="input"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {isFiltering && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink-200/70 pt-3">
                <p className="text-sm text-ink-600" aria-live="polite">
                  Showing <span className="font-semibold text-ink-900">{visibleProducts.length}</span>{' '}
                  of {products.length} products
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-semibold text-clay-700 underline-offset-4 hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {loading && (
        <div className={GRID_CLASS}>
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="card overflow-hidden" aria-hidden="true">
              <div className="skeleton aspect-square rounded-none" />
              <div className="space-y-2.5 p-4">
                <div className="skeleton h-2.5 w-1/3" />
                <div className="skeleton h-3.5 w-4/5" />
                <div className="skeleton h-3 w-1/2" />
                <div className="skeleton h-4 w-1/3" />
                <div className="skeleton h-8 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !hasProducts && (
        <EmptyState
          icon={FiPackage}
          title="No products yet"
          description="Add your first listing and it will appear on the storefront straight away."
          actionLabel="Add product"
          onAction={() => setOpenUpload(true)}
        />
      )}

      {!loading && hasProducts && visibleProducts.length === 0 && (
        <EmptyState
          icon={FiSearch}
          title="No products match those filters"
          description="Try a different search term or category."
          actionLabel="Clear filters"
          onAction={clearFilters}
        />
      )}

      {!loading && visibleProducts.length > 0 && (
        <div className={GRID_CLASS}>
          {visibleProducts.map((product) => (
            <AdminProductCard key={product._id} data={product} fetchdata={fetchAllProducts} />
          ))}
        </div>
      )}

      {openUpload && (
        <UploadProduct onClose={() => setOpenUpload(false)} fetchdata={fetchAllProducts} />
      )}
    </div>
  )
}

export default AllProduct
