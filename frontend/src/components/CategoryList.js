import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SummaryApi from '../common'
import productCategory from '../helpers/productCategory'

const labelFor = (value) =>
  productCategory.find((category) => category.value === value)?.label || value

/**
 * Category shortcuts rail.
 *
 * The previous implementation auto-scrolled forever via a CSS marquee with
 * duplicated items and an inline `width: 100/(n*2)%`, which fought the flex gap
 * and produced misaligned tiles. It also meant navigation targets were sliding
 * away while users tried to click them, and the "dots" underneath advanced on a
 * timer without moving anything.
 *
 * This version is a plain, user-driven scroll rail: predictable, and it collapses
 * to a grid on wide screens where everything fits anyway.
 */
const CategoryList = () => {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const fetchCategories = async () => {
      try {
        const response = await fetch(SummaryApi.categoryProduct.url)
        const result = await response.json()
        if (!cancelled) setCategories(Array.isArray(result?.data) ? result.data : [])
      } catch (error) {
        if (!cancelled) setCategories([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchCategories()
    return () => {
      cancelled = true
    }
  }, [])

  if (!loading && categories.length === 0) return null

  return (
    <section aria-label="Shop by category" className="border-b border-ink-200 bg-white">
      <div className="container-page py-8 md:py-10">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold text-ink-950 md:text-xl">Shop by craft</h2>
          <Link
            to="/product-category"
            className="shrink-0 text-sm font-semibold text-clay-700 transition-colors hover:text-clay-800"
          >
            All categories
          </Link>
        </div>

        <ul className="no-scrollbar snap-rail -mx-4 flex gap-5 overflow-x-auto px-4 pb-1 sm:gap-7 lg:mx-0 lg:justify-between lg:px-0">
          {loading
            ? Array.from({ length: 8 }).map((_, index) => (
                <li key={index} className="shrink-0" aria-hidden="true">
                  <div className="skeleton h-20 w-20 rounded-full md:h-24 md:w-24" />
                  <div className="skeleton mx-auto mt-3 h-3 w-16" />
                </li>
              ))
            : categories.map((item) => (
                <li key={item?.category} className="snap-item shrink-0">
                  <Link
                    to={`/product-category?category=${item?.category}`}
                    className="group flex w-24 flex-col items-center gap-2.5 md:w-28"
                  >
                    <span className="block h-20 w-20 overflow-hidden rounded-full bg-ink-100 ring-1 ring-ink-200 transition-all duration-300 ease-out-soft group-hover:ring-2 group-hover:ring-clay-500 md:h-24 md:w-24">
                      <img
                        src={item?.productImage?.[0]}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out-soft group-hover:scale-110"
                      />
                    </span>
                    <span className="text-center text-xs font-medium leading-tight text-ink-700 transition-colors group-hover:text-clay-700 md:text-sm">
                      {labelFor(item?.category)}
                    </span>
                  </Link>
                </li>
              ))}
        </ul>
      </div>
    </section>
  )
}

export default CategoryList
