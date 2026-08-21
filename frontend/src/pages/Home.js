import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { FiArrowRight, FiAward, FiLock, FiSearch, FiTruck, FiUsers } from 'react-icons/fi'

import BannerProduct from '../components/BannerProduct'
import CategoryList from '../components/CategoryList'
import HorizontalCardProduct from '../components/HorizontalCardProduct'
import VerticalCardProduct from '../components/VerticalProductCard'
import productCategory from '../helpers/productCategory'
import herobg from '../assest/herobg.jpeg'

/* Sections featured on the landing page.
 *
 * The page used to render seven product rails (two compact rows plus five poster
 * rails) and then list all thirteen categories as text links underneath the
 * category rail that already sits at the top. Same pattern seven times over and
 * the same navigation twice — it read as long rather than considered.
 *
 * One compact row for variety, three poster rails, each with its own "View all".
 * Both rail components return null for an empty category, so a quiet category
 * costs nothing but leaves no orphaned heading either. */
const COMPACT_ROW = {
  category: 'utensils',
  heading: 'Metal & copper utensils',
  subtitle: 'Hand-beaten brass and copper for everyday cooking and serving.',
}

const FEATURED_COLLECTIONS = [
  {
    category: 'basket',
    heading: 'Handwoven baskets & storage',
    subtitle: 'Bamboo, cane and sisal pieces woven by hand over several days.',
  },
  {
    category: 'clothing',
    heading: 'Traditional attire',
    subtitle: 'Dhaka weaves, pashmina and cultural garments made on family looms.',
  },
  {
    category: 'art',
    heading: 'Cultural art & paintings',
    subtitle: 'Thangka, paubha and folk works that carry generations of technique.',
  },
  {
    category: 'wooden_crafts',
    heading: 'Wooden & bamboo crafts',
    subtitle: 'Hand-carved panels, bowls and utility pieces in local hardwoods.',
  },
]

/* Kept to one line each. The previous version gave every item a full sentence in
   a tall four-column band, which pushed the first products well below the fold. */
const VALUE_PROPS = [
  { icon: FiAward, title: 'Genuinely handmade', description: 'From a named maker, never a factory.' },
  { icon: FiUsers, title: 'Artisans paid directly', description: 'Sellers set their own prices.' },
  { icon: FiLock, title: 'Secure checkout', description: 'Card details handled by Stripe.' },
  { icon: FiTruck, title: 'Packed with care', description: 'Fragile craft, protected in transit.' },
]

const Home = () => {
  const navigate = useNavigate()
  const user = useSelector((state) => state?.user?.user)
  const [term, setTerm] = useState('')

  const handleSearch = (e) => {
    e.preventDefault()
    const trimmed = term.trim()
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
  }

  return (
    <>
      {/* ==================== Hero ==================== */}
      <section className="relative isolate overflow-hidden">
        <img
          src={herobg}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          aria-hidden="true"
        />
        {/* Layered scrim: darker at the foot so the search field and meta line stay
            legible over any photograph, lighter across the middle so the image is
            still visible rather than flattened to grey. */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-ink-950/85 via-ink-950/60 to-ink-950/90"
          aria-hidden="true"
        />

        <div className="container-page relative py-20 md:py-28 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            {/* An uppercase rule-and-label eyebrow reads more editorial than a
                filled pill, and doesn't compete with the buttons below. */}
            <p className="flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-brass-300">
              <span className="h-px w-8 bg-brass-400/60" aria-hidden="true" />
              Sourced directly from artisans
              <span className="h-px w-8 bg-brass-400/60" aria-hidden="true" />
            </p>

            <h1 className="mt-6 text-4xl font-bold leading-[1.1] text-white sm:text-5xl md:text-6xl">
              Authentic traditional craft,
              <span className="block text-brass-200">straight from the makers</span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/75 md:text-lg">
              Handwoven textiles, clay and copper ware, folk instruments and cultural
              artefacts — each piece made by hand and shipped with its story.
            </p>

            {/* --- Search ---
                One combined control rather than a field plus a detached pill: it
                reads as a single affordance and the whole thing lights up on focus. */}
            <form onSubmit={handleSearch} role="search" className="mx-auto mt-10 max-w-xl">
              <label htmlFor="hero-search" className="sr-only">
                Search for a craft
              </label>

              <div className="flex items-center gap-2 rounded-full bg-white p-1.5 shadow-xl ring-1 ring-white/20 transition focus-within:ring-2 focus-within:ring-brass-400">
                <FiSearch
                  className="ml-3 h-4 w-4 shrink-0 text-ink-400"
                  aria-hidden="true"
                />
                <input
                  id="hero-search"
                  type="search"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Try “copper pot”, “dhaka”, or “thangka”…"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
                />
                <button type="submit" className="btn-primary shrink-0">
                  Search
                </button>
              </div>
            </form>

            <div className="mt-8 flex justify-center">
              <Link to="/product-category" className="btn-brass btn-lg">
                Browse every category
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {/* Factual, checkable claims only — no invented customer counts. */}
            <p className="mt-9 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-white/60">
              <span>{productCategory.length} traditional crafts</span>
              <span aria-hidden="true">·</span>
              <span>Direct from makers</span>
              <span aria-hidden="true">·</span>
              <span>Secure Stripe checkout</span>
            </p>
          </div>
        </div>
      </section>

      {/* ==================== Trust strip ==================== */}
      <section aria-label="Why shop here" className="border-b border-ink-200 bg-white">
        <div className="container-page py-7">
          <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUE_PROPS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-50 text-clay-700">
                  <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-sans text-sm font-semibold leading-tight text-ink-950">
                    {title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-600">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ==================== Shop by craft ==================== */}
      {/* The single category presentation on the page. The thirteen-item text grid
          that used to sit at the foot duplicated this rail; the header dropdown and
          /product-category both still reach every category, including quiet ones. */}
      <CategoryList />

      {/* ==================== Promotional carousel ==================== */}
      <BannerProduct />

      {/* ==================== Compact row ==================== */}
      <div className="container-page">
        <HorizontalCardProduct
          category={COMPACT_ROW.category}
          heading={COMPACT_ROW.heading}
          subtitle={COMPACT_ROW.subtitle}
        />
      </div>

      {/* ==================== Artisan collections ==================== */}
      <section className="section border-t border-ink-200 bg-white">
        <div className="container-page">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-ink-950 md:text-4xl">
              Artisan collections
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-600">
              Curated groupings of work that share a material, a region or a technique.
            </p>
          </div>

          {/* Each rail brings its own SectionHeading, so no heading styles are
              hand-rolled here — the old version drew a second clay underline of its
              own beneath one that SectionHeading had already drawn. */}
          <div className="space-y-16">
            {FEATURED_COLLECTIONS.map((collection) => (
              <VerticalCardProduct
                key={collection.category}
                category={collection.category}
                heading={collection.heading}
                subtitle={collection.subtitle}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ==================== Closing CTA ==================== */}
      <section className="relative isolate overflow-hidden bg-clay-800">
        {/* A soft radial lift stops a large flat block of colour reading as a
            placeholder. */}
        <div
          className="absolute inset-0 bg-[radial-gradient(60%_120%_at_50%_0%,rgba(255,255,255,0.14),transparent)]"
          aria-hidden="true"
        />

        <div className="container-page relative py-16 text-center md:py-20">
          <h2 className="mx-auto max-w-2xl text-3xl font-bold text-white md:text-4xl">
            Keep a tradition in circulation
          </h2>

          {/* Offering an account to someone already signed in is the kind of detail
              that makes a storefront feel unfinished. */}
          {user?._id ? (
            <>
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-clay-100/90">
                New work is listed by artisans regularly. Pick up where you left off, or
                see what has arrived since your last visit.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <Link to="/product-category" className="btn-brass btn-lg">
                  Continue browsing
                  <FiArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/myorder"
                  className="btn btn-lg border border-white/40 text-white hover:bg-white/10"
                >
                  My orders
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-clay-100/90">
                Create an account to save your orders, track deliveries and hear about new
                work as artisans list it.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <Link to="/signup" className="btn-brass btn-lg">
                  Create a free account
                </Link>
                <Link
                  to="/product-category"
                  className="btn btn-lg border border-white/40 text-white hover:bg-white/10"
                >
                  Start browsing
                </Link>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  )
}

export default Home
