import React from 'react'
import { Link } from 'react-router-dom'
import { FiArrowLeft, FiSearch } from 'react-icons/fi'
import productCategory from '../helpers/productCategory'

/**
 * 404 page. The app previously had no catch-all route, so a mistyped URL
 * rendered the layout with a completely blank main area and no way forward.
 */
const NotFound = () => (
  <div className="container-page flex flex-col items-center py-20 text-center md:py-28">
    <p className="font-display text-6xl font-bold text-clay-700 md:text-7xl">404</p>

    <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink-950 md:text-3xl">
      We couldn't find that page
    </h1>

    <p className="mt-3 max-w-md text-sm text-ink-600 md:text-base">
      The link may be out of date, or the piece you were looking for is no longer listed.
    </p>

    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
      <Link to="/" className="btn-primary">
        <FiArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>
      <Link to="/product-category" className="btn-secondary">
        <FiSearch className="h-4 w-4" aria-hidden="true" />
        Browse all products
      </Link>
    </div>

    <div className="mt-12 w-full max-w-2xl border-t border-ink-200 pt-8">
      <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-ink-500">
        Popular categories
      </h2>
      <ul className="mt-4 flex flex-wrap justify-center gap-2">
        {productCategory.slice(0, 8).map((category) => (
          <li key={category.value}>
            <Link
              to={`/product-category?category=${category.value}`}
              className="inline-block rounded-full border border-ink-200 bg-white px-3.5 py-1.5 text-sm text-ink-700 transition-colors hover:border-clay-300 hover:bg-clay-50 hover:text-clay-800"
            >
              {category.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </div>
)

export default NotFound
