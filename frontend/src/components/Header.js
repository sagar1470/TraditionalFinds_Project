import React, { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import {
  FiChevronDown,
  FiCreditCard,
  FiGrid,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiSearch,
  FiSettings,
  FiShield,
  FiShoppingBag,
  FiUser,
  FiX,
} from 'react-icons/fi'

import Logo1 from '../assest/Logo1.jpg'
import SummaryApi from '../common'
import ROLE from '../common/role'
import Context from '../context'
import { setUserDetails } from '../store/userSlice'
import productCategory from '../helpers/productCategory'
import useDismiss from '../hooks/useDismiss'
import EditProfileModal from './EditProfileModal'
import { fetchWithAuth, clearToken } from '../helpers/authToken'

const Header = () => {
  const user = useSelector((state) => state?.user?.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { cartProductCount } = useContext(Context)

  const [accountOpen, setAccountOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [editProfileOpen, setEditProfileOpen] = useState(false)

  const accountRef = useRef(null)
  const categoriesRef = useRef(null)
  const mobileSearchRef = useRef(null)
  const mobileSearchInput = useRef(null)

  useDismiss(accountRef, accountOpen, () => setAccountOpen(false))
  useDismiss(categoriesRef, categoriesOpen, () => setCategoriesOpen(false))
  useDismiss(mobileSearchRef, mobileSearchOpen, () => setMobileSearchOpen(false))

  /* --- Search ---------------------------------------------------------------
   * The old header called navigate() on every keystroke, which pushed a history
   * entry per character and made the back button unusable. Search now submits
   * explicitly, and only live-updates (via replace) while already on /search.
   */
  const urlQuery = useMemo(
    () => new URLSearchParams(location.search).get('q') || '',
    [location.search]
  )
  const [term, setTerm] = useState(urlQuery)

  // Keep the field in sync when the URL changes from elsewhere (links, back button)
  useEffect(() => {
    setTerm(urlQuery)
  }, [urlQuery])

  const onSearchPage = location.pathname === '/search'

  useEffect(() => {
    if (!onSearchPage || term === urlQuery) return

    const timer = setTimeout(() => {
      navigate(term ? `/search?q=${encodeURIComponent(term)}` : '/search', { replace: true })
    }, 350)

    return () => clearTimeout(timer)
  }, [term, urlQuery, onSearchPage, navigate])

  const submitSearch = (e) => {
    e.preventDefault()
    const trimmed = term.trim()
    setMobileSearchOpen(false)
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
  }

  /* --- Close transient UI on navigation ----------------------------------- */
  useEffect(() => {
    setAccountOpen(false)
    setCategoriesOpen(false)
    setMobileMenuOpen(false)
    setMobileSearchOpen(false)
  }, [location.pathname, location.search])

  /* --- Lock background scroll while the mobile drawer is open ------------- */
  useEffect(() => {
    if (!mobileMenuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileMenuOpen])

  useEffect(() => {
    if (mobileSearchOpen) mobileSearchInput.current?.focus()
  }, [mobileSearchOpen])

  const handleLogout = async () => {
    try {
      const response = await fetchWithAuth(SummaryApi.logout.url, {
        method: SummaryApi.logout.method,
      })
      const result = await response.json()

      if (result.success) {
        toast.success(result.message)
        clearToken()
        dispatch(setUserDetails(null))
        navigate('/')
      } else {
        toast.error(result.message || 'Could not sign you out. Please try again.')
      }
    } catch (error) {
      toast.error('Network error. Please check your connection and try again.')
    }
  }

  const openEditProfile = () => {
    setAccountOpen(false)
    setMobileMenuOpen(false)
    setEditProfileOpen(true)
  }

  const isAdmin = user?.role === ROLE.ADMIN
  const cartCount = Number(cartProductCount) || 0

  const accountLinks = [
    { to: '/myorder', label: 'My orders', icon: FiPackage },
    { to: '/paid-order', label: 'Payment history', icon: FiCreditCard },
  ]

  const navLinkClass = ({ isActive }) =>
    `rounded-full px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-clay-50 text-clay-800' : 'text-ink-700 hover:bg-ink-100 hover:text-ink-950'
    }`

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-ink-200/80 bg-white/95 shadow-header backdrop-blur-md">
        <div className="container-page">
          <div className="flex h-header items-center gap-2 sm:gap-4">
            {/* --- Mobile: open navigation drawer --- */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              className="-ml-2 rounded-full p-2.5 text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-950 lg:hidden"
            >
              <FiMenu className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* --- Brand --- */}
            <Link to="/" className="flex shrink-0 items-center gap-2.5">
              <img
                src={Logo1}
                alt=""
                className="h-10 w-10 rounded-full object-cover ring-1 ring-ink-200"
              />
              <span className="font-display text-base font-bold leading-none tracking-tight text-ink-950 xs:text-lg">
                Traditional&nbsp;Finds
              </span>
            </Link>

            {/* --- Desktop primary navigation --- */}
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
              <div className="relative" ref={categoriesRef}>
                <button
                  type="button"
                  onClick={() => setCategoriesOpen((open) => !open)}
                  aria-expanded={categoriesOpen}
                  aria-haspopup="true"
                  className="flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-950"
                >
                  Categories
                  <FiChevronDown
                    className={`h-4 w-4 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {categoriesOpen && (
                  <div className="absolute left-0 top-full mt-2 w-[34rem] animate-scale-in origin-top-left rounded-2xl border border-ink-200 bg-white p-3 shadow-card-hover">
                    <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">
                      Browse by craft
                    </p>
                    <ul className="grid grid-cols-2 gap-0.5">
                      {productCategory.map((category) => (
                        <li key={category.value}>
                          <Link
                            to={`/product-category?category=${category.value}`}
                            className="block rounded-lg px-2 py-2 text-sm text-ink-700 transition-colors hover:bg-clay-50 hover:text-clay-800"
                          >
                            {category.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <NavLink to="/product-category" end className={navLinkClass}>
                Shop all
              </NavLink>
            </nav>

            {/* --- Desktop search --- */}
            <form
              onSubmit={submitSearch}
              role="search"
              className="ml-auto hidden w-full max-w-xl md:flex"
            >
              <label htmlFor="site-search" className="sr-only">
                Search products
              </label>
              <div className="flex w-full items-center rounded-full border border-ink-300 bg-white transition-colors focus-within:border-clay-600 focus-within:ring-2 focus-within:ring-clay-600/20">
                <input
                  id="site-search"
                  type="search"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Search pottery, textiles, copper utensils…"
                  className="w-full min-w-0 bg-transparent px-4 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="m-1 flex h-9 w-11 shrink-0 items-center justify-center rounded-full bg-clay-700 text-white transition-colors hover:bg-clay-800"
                >
                  <FiSearch className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>

            {/* --- Right-hand controls --- */}
            <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-2">
              {/* Mobile search toggle — the old header had no mobile search at all */}
              <div className="md:hidden" ref={mobileSearchRef}>
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen((open) => !open)}
                  aria-label="Search"
                  aria-expanded={mobileSearchOpen}
                  className="rounded-full p-2.5 text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-950"
                >
                  <FiSearch className="h-5 w-5" aria-hidden="true" />
                </button>

                {mobileSearchOpen && (
                  <div className="absolute inset-x-0 top-full animate-fade-in border-b border-ink-200 bg-white p-3 shadow-card">
                    <form onSubmit={submitSearch} role="search" className="flex gap-2">
                      <label htmlFor="mobile-search" className="sr-only">
                        Search products
                      </label>
                      <input
                        id="mobile-search"
                        ref={mobileSearchInput}
                        type="search"
                        value={term}
                        onChange={(e) => setTerm(e.target.value)}
                        placeholder="Search products…"
                        className="input"
                      />
                      <button type="submit" className="btn-primary shrink-0">
                        <FiSearch className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only sm:not-sr-only">Search</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {isAdmin && (
                <Link
                  to="/admin-panel/all-product"
                  className="hidden items-center gap-1.5 rounded-full border border-clay-200 bg-clay-50 px-3 py-2 text-sm font-semibold text-clay-800 transition-colors hover:bg-clay-100 lg:flex"
                >
                  <FiShield className="h-4 w-4" aria-hidden="true" />
                  Admin
                </Link>
              )}

              {/* Cart */}
              <Link
                to="/cart-product"
                className="relative flex items-center gap-2 rounded-full px-2.5 py-2 text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-950"
              >
                <span className="relative">
                  <FiShoppingBag className="h-5 w-5" aria-hidden="true" />
                  {cartCount > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-clay-700 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </span>
                <span className="hidden text-sm font-medium xl:inline">Cart</span>
                <span className="sr-only">
                  {cartCount > 0 ? `Cart, ${cartCount} items` : 'Cart, empty'}
                </span>
              </Link>

              {/* Account */}
              {user?._id ? (
                <div className="relative" ref={accountRef}>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((open) => !open)}
                    aria-expanded={accountOpen}
                    aria-haspopup="true"
                    className="flex items-center gap-1.5 rounded-full p-1 pr-2 transition-colors hover:bg-ink-100"
                  >
                    {user?.profilePic ? (
                      <img
                        src={user.profilePic}
                        alt=""
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-ink-200"
                      />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-clay-700 text-sm font-semibold text-white">
                        {user?.name?.trim()?.charAt(0)?.toUpperCase() || (
                          <FiUser className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    )}
                    <FiChevronDown
                      className={`hidden h-4 w-4 text-ink-500 transition-transform sm:block ${
                        accountOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span className="sr-only">Account menu</span>
                  </button>

                  {accountOpen && (
                    <div className="absolute right-0 top-full mt-2 w-64 animate-scale-in origin-top-right overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card-hover">
                      <div className="border-b border-ink-100 px-4 py-3">
                        <p className="truncate text-sm font-semibold text-ink-900">{user?.name}</p>
                        <p className="truncate text-xs text-ink-500">{user?.email}</p>
                      </div>

                      <div className="p-2">
                        {isAdmin && (
                          <Link
                            to="/admin-panel/all-product"
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink-700 transition-colors hover:bg-clay-50 hover:text-clay-800"
                          >
                            <FiShield className="h-4 w-4" aria-hidden="true" />
                            Admin dashboard
                          </Link>
                        )}

                        {accountLinks.map(({ to, label, icon: Icon }) => (
                          <Link
                            key={to}
                            to={to}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink-700 transition-colors hover:bg-clay-50 hover:text-clay-800"
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            {label}
                          </Link>
                        ))}

                        <button
                          type="button"
                          onClick={openEditProfile}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink-700 transition-colors hover:bg-clay-50 hover:text-clay-800"
                        >
                          <FiSettings className="h-4 w-4" aria-hidden="true" />
                          Edit profile
                        </button>
                      </div>

                      <div className="border-t border-ink-100 p-2">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
                        >
                          <FiLogOut className="h-4 w-4" aria-hidden="true" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link to="/login" className="btn-primary btn-sm md:px-5 md:py-2.5 md:text-sm">
                  <FiUser className="h-4 w-4" aria-hidden="true" />
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* --- Mobile navigation drawer ---------------------------------------- */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-ink-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col bg-white shadow-2xl"
          >
            <div className="flex h-header items-center justify-between border-b border-ink-200 px-4">
              <span className="font-display text-lg font-bold text-ink-950">Menu</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-full p-2 text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-950"
              >
                <FiX className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {user?._id && (
                <div className="mb-4 flex items-center gap-3 rounded-xl bg-ink-50 p-3">
                  {user?.profilePic ? (
                    <img
                      src={user.profilePic}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-clay-700 text-base font-semibold text-white">
                      {user?.name?.trim()?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{user?.name}</p>
                    <p className="truncate text-xs text-ink-500">{user?.email}</p>
                  </div>
                </div>
              )}

              <nav aria-label="Mobile">
                <Link
                  to="/product-category"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-3 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-100"
                >
                  <FiGrid className="h-4 w-4" aria-hidden="true" />
                  Shop all products
                </Link>

                {user?._id &&
                  accountLinks.map(({ to, label, icon: Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-3 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-100"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </Link>
                  ))}

                {user?._id && (
                  <button
                    type="button"
                    onClick={openEditProfile}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-100"
                  >
                    <FiSettings className="h-4 w-4" aria-hidden="true" />
                    Edit profile
                  </button>
                )}

                {isAdmin && (
                  <Link
                    to="/admin-panel/all-product"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-3 text-sm font-medium text-clay-800 transition-colors hover:bg-clay-50"
                  >
                    <FiShield className="h-4 w-4" aria-hidden="true" />
                    Admin dashboard
                  </Link>
                )}

                <p className="mt-5 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-ink-500">
                  Categories
                </p>
                <ul>
                  {productCategory.map((category) => (
                    <li key={category.value}>
                      <Link
                        to={`/product-category?category=${category.value}`}
                        className="block rounded-xl px-3 py-2.5 text-sm text-ink-700 transition-colors hover:bg-ink-100"
                      >
                        {category.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="border-t border-ink-200 p-4">
              {user?._id ? (
                <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                  <FiLogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              ) : (
                <div className="grid gap-2">
                  <Link to="/login" className="btn-primary w-full">
                    Sign in
                  </Link>
                  <Link to="/signup" className="btn-secondary w-full">
                    Create an account
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rendered outside the dropdown and drawer: both unmount as soon as the
          modal opens, which would take a nested dialog with them. */}
      {editProfileOpen && user?._id && (
        <EditProfileModal onClose={() => setEditProfileOpen(false)} />
      )}
    </>
  )
}

export default Header
