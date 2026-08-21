import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FiChevronDown, FiChevronRight, FiFilter, FiPackage, FiX } from 'react-icons/fi'

import SummaryApi from '../common'
import productCategory from '../helpers/productCategory'
import ProductGrid from '../components/ui/ProductGrid'
import EmptyState from '../components/ui/EmptyState'

/* The default option used to read "Relevance", which promised a ranking that
   does not exist: /get-product and /filter-product both call
   productModel.find() with no .sort(), and there is no text index or search
   term on this page, so the fallback order was really just Mongo's natural
   document order. Newest-first is honest, useful, and the schema has
   timestamps to back it. The 'asc'/'dsc' values are kept so existing links
   and bookmarks still resolve. */
const SORT_OPTIONS = [
  { value: '', label: 'Newest first' },
  { value: 'asc', label: 'Price: low to high' },
  { value: 'dsc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A to Z' },
]

const categoryLabel = (value) =>
  productCategory.find((category) => category.value === value)?.label || value

const CategoryProduct = () => {
  const location = useLocation()
  const navigate = useNavigate()

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtersOpen, setFiltersOpen] = useState(false)

  /* The URL is the single source of truth for filters and sorting.
     The old page kept a duplicate copy in state and had an effect that called
     navigate() on every change to it — including the initial mount, which
     immediately rewrote the URL and dropped any category passed in by a link. */
  const selectedCategories = useMemo(
    () => new URLSearchParams(location.search).getAll('category'),
    [location.search]
  )
  const sortBy = useMemo(
    () => new URLSearchParams(location.search).get('sort') || '',
    [location.search]
  )

  const updateParams = useCallback(
    (mutate) => {
      const params = new URLSearchParams(location.search)
      mutate(params)
      navigate(`/product-category?${params.toString()}`, { replace: true })
    },
    [location.search, navigate]
  )

  const toggleCategory = (value) => {
    updateParams((params) => {
      const current = params.getAll('category')
      params.delete('category')
      const nextValues = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
      nextValues.forEach((item) => params.append('category', item))
    })
  }

  const clearFilters = () => {
    updateParams((params) => params.delete('category'))
  }

  const changeSort = (value) => {
    updateParams((params) => {
      if (value) params.set('sort', value)
      else params.delete('sort')
    })
  }

  /* --- Data ---------------------------------------------------------------
     With no category selected this page acts as "shop all", so it reads the
     full catalogue. With categories selected it uses the filter endpoint,
     which does a proper $in match — the old code posted an array to
     /category-product, which expects a single category string and returned
     nothing for multi-select filters. */
  useEffect(() => {
    let cancelled = false
    setLoading(true)

    const fetchProducts = async () => {
      try {
        const request = selectedCategories.length
          ? fetch(SummaryApi.filterProduct.url, {
              method: SummaryApi.filterProduct.method,
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ category: selectedCategories }),
            })
          : fetch(SummaryApi.allProduct.url, { method: SummaryApi.allProduct.method })

        const response = await request
        const result = await response.json()
        if (!cancelled) setProducts(Array.isArray(result?.data) ? result.data : [])
      } catch (error) {
        if (!cancelled) setProducts([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchProducts()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search])

  // Sort a copy — the old handler called .sort() on the state array directly,
  // mutating React state in place.
  const sortedProducts = useMemo(() => {
    const priceOf = (product) => Number(product?.sellingPrice) || 0
    const createdAtOf = (product) => new Date(product?.createdAt || 0).getTime()

    return [...products].sort((a, b) => {
      switch (sortBy) {
        case 'asc':
          return priceOf(a) - priceOf(b)
        case 'dsc':
          return priceOf(b) - priceOf(a)
        case 'name':
          return (a?.productName || '').localeCompare(b?.productName || '')
        default:
          return createdAtOf(b) - createdAtOf(a)
      }
    })
  }, [products, sortBy])

  // Lock the page behind the mobile sheet and let Escape dismiss it
  useEffect(() => {
    if (!filtersOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setFiltersOpen(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [filtersOpen])

  /* Categories only. Sorting lives in the results toolbar where it applies to
     what you are looking at, instead of being a second radio group buried in
     the filter rail. */
  const categoryList = (
    <ul className="space-y-1">
      {productCategory.map((category) => {
        const checked = selectedCategories.includes(category.value)

        return (
          <li key={category.value}>
            <label
              htmlFor={`filter-${category.value}`}
              className={`flex cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                checked ? 'bg-clay-50 text-clay-900' : 'text-ink-700 hover:bg-ink-50'
              }`}
            >
              <input
                id={`filter-${category.value}`}
                type="checkbox"
                value={category.value}
                checked={checked}
                onChange={() => toggleCategory(category.value)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-ink-300 text-clay-700 focus:ring-clay-600"
              />
              <span className={checked ? 'font-medium' : undefined}>{category.label}</span>
            </label>
          </li>
        )
      })}
    </ul>
  )

  const heading =
    selectedCategories.length === 1
      ? categoryLabel(selectedCategories[0])
      : selectedCategories.length > 1
        ? `${selectedCategories.length} categories`
        : 'All products'

  const resultCount = sortedProducts.length
  const countLabel = `${resultCount} ${resultCount === 1 ? 'product' : 'products'}`

  return (
    <div className="container-page pb-12 pt-4 md:pb-16 md:pt-6">
      {/* --- Breadcrumb --- */}
      <nav aria-label="Breadcrumb" className="mb-2">
        <ol className="flex items-center gap-1.5 text-xs text-ink-500">
          <li>
            <Link to="/" className="transition-colors hover:text-clay-700">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <FiChevronRight className="h-3.5 w-3.5" />
          </li>
          <li className="truncate font-medium text-ink-700" aria-current="page">
            {heading}
          </li>
        </ol>
      </nav>

      {/* --- Header ---
          Count sits on the title's baseline rather than on its own line below
          it. It was previously rendered twice — here and again in the results
          toolbar — which cost two extra rows of height for one fact. */}
      <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950 md:text-3xl">{heading}</h1>
        <p className="text-sm text-ink-500" aria-live="polite">
          {loading ? 'Loading…' : countLabel}
        </p>
      </header>

      <div className="lg:grid lg:grid-cols-[16rem,1fr] lg:gap-8">
        {/* --- Desktop filter rail --- */}
        <aside className="hidden lg:block">
          <div className="card sticky top-[calc(var(--header-h)+1.5rem)] max-h-[calc(100vh-var(--header-h)-3rem)] overflow-y-auto p-4">
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                Category
              </h2>
              {selectedCategories.length > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-clay-700 underline-offset-2 hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {categoryList}
          </div>
        </aside>

        {/* --- Results --- */}
        <div className="min-w-0">
          {/* Controls and active filters share one bordered block, so the top
              of the results column is a single band rather than three stacked
              rows each with their own margin. The filter trigger is
              mobile-only; this whole page used to be hidden below lg, so on a
              phone it rendered completely blank. */}
          <div className="mb-5 border-b border-ink-200 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                className="btn-secondary lg:hidden"
              >
                <FiFilter className="h-4 w-4" aria-hidden="true" />
                Filters
                {selectedCategories.length > 0 && (
                  <span className="rounded-full bg-clay-700 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
                    {selectedCategories.length}
                  </span>
                )}
              </button>

              {/* Pill-shaped to match the Filters button beside it. The `.input`
                  class was the wrong fit here: it is a full-width, square-ish
                  field built for forms, and next to a rounded button it read as
                  a stray text box. The native arrow is replaced with a chevron
                  so it looks the same across browsers. */}
              <div className="relative ml-auto">
                <label htmlFor="category-sort" className="sr-only">
                  Sort products
                </label>
                <select
                  id="category-sort"
                  value={sortBy}
                  onChange={(e) => changeSort(e.target.value)}
                  className="cursor-pointer appearance-none rounded-full border border-ink-300 bg-white py-2.5 pl-5 pr-10 text-sm font-semibold leading-none text-ink-800 transition-colors hover:border-clay-600 hover:text-clay-700 focus:border-clay-600 focus:outline-none focus:ring-2 focus:ring-clay-600/20"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value || 'newest'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <FiChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* --- Active filter chips --- */}
            {selectedCategories.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {selectedCategories.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => toggleCategory(value)}
                    title={categoryLabel(value)}
                    aria-label={`Remove ${categoryLabel(value)} filter`}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-clay-200 bg-clay-50 py-1.5 pl-3 pr-2 text-xs font-medium text-clay-800 transition-colors hover:bg-clay-100"
                  >
                    <span className="truncate">{categoryLabel(value)}</span>
                    <FiX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                ))}

                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-ink-600 underline-offset-2 hover:text-clay-700 hover:underline"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {loading && <ProductGrid loading skeletonCount={8} columns="withSidebar" />}

          {!loading && resultCount > 0 && (
            <ProductGrid products={sortedProducts} columns="withSidebar" />
          )}

          {!loading && resultCount === 0 && (
            <EmptyState
              icon={FiPackage}
              title="No products in this selection"
              description="Nothing has been listed under these categories yet. Try removing a filter or browsing everything on offer."
              actionLabel={selectedCategories.length ? 'Clear filters' : undefined}
              onAction={selectedCategories.length ? clearFilters : undefined}
            />
          )}
        </div>
      </div>

      {/* --- Mobile filter sheet --- */}
      {filtersOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-ink-950/50"
            onClick={() => setFiltersOpen(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter products"
            className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-5 py-4">
              <h2 className="text-base font-semibold text-ink-950">Filter by category</h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                aria-label="Close filters"
                className="-mr-2 rounded-full p-2 text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-950"
              >
                <FiX className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3">{categoryList}</div>

            <div className="flex items-center gap-3 border-t border-ink-200 px-5 py-4">
              {selectedCategories.length > 0 && (
                <button type="button" onClick={clearFilters} className="btn-secondary">
                  Clear all
                </button>
              )}
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="btn-primary flex-1"
              >
                Show {countLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CategoryProduct
