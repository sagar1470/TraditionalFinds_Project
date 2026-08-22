import React, { useContext, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  FiClipboard,
  FiCreditCard,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiShield,
  FiUser,
  FiUsers,
  FiX,
} from 'react-icons/fi'

import ROLE from '../common/role'
import SummaryApi from '../common'
import Context from '../context'
import { setUserDetails } from '../store/userSlice'
import { fetchWithAuth, clearToken } from '../helpers/authToken'

const NAV_ITEMS = [
  { to: 'all-product', label: 'Products', icon: FiPackage },
  { to: 'order-request', label: 'Order requests', icon: FiClipboard },
  { to: 'all-paid-order', label: 'Transactions', icon: FiCreditCard },
  { to: 'all-users', label: 'Users', icon: FiUsers },
]

const AdminPanel = () => {
  const user = useSelector((state) => state?.user?.user)
  const { authChecked } = useContext(Context)
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()
  const [navOpen, setNavOpen] = useState(false)

  /* Only redirect once we actually know who the visitor is.
     The old guard was `useEffect(() => { if (user?.role !== ADMIN) navigate("/") })`
     with no dependency array — so it ran after every render, and because `user`
     starts as null while the session request is still in flight it bounced
     admins to the homepage whenever they refreshed an admin URL. */
  useEffect(() => {
    if (authChecked && user?.role !== ROLE.ADMIN) {
      navigate('/', { replace: true })
    }
  }, [authChecked, user?.role, navigate])

  // Close the mobile drawer whenever the route changes
  useEffect(() => {
    setNavOpen(false)
  }, [location.pathname])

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
        toast.error(result.message || 'Could not sign you out')
      }
    } catch (error) {
      toast.error('Network error. Please try again.')
    }
  }

  if (!authChecked) {
    return (
      <div className="container-page py-20">
        <div className="mx-auto max-w-sm space-y-3 text-center">
          <div className="skeleton mx-auto h-10 w-10 rounded-full" />
          <div className="skeleton mx-auto h-4 w-40" />
          <p className="sr-only">Checking your permissions…</p>
        </div>
      </div>
    )
  }

  if (user?.role !== ROLE.ADMIN) return null

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-clay-700 text-white shadow-sm'
        : 'text-ink-700 hover:bg-ink-100 hover:text-ink-950'
    }`

  const profileCard = (
    <div className="flex items-center gap-3 border-b border-ink-200 px-4 py-5">
      <div className="relative shrink-0">
        {user?.profilePic ? (
          <img
            src={user.profilePic}
            alt=""
            className="h-12 w-12 rounded-full object-cover ring-1 ring-ink-200"
          />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-clay-700 text-lg font-semibold text-white">
            {user?.name?.trim()?.charAt(0)?.toUpperCase() || (
              <FiUser className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
        )}
        <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brass-500 ring-2 ring-white">
          <FiShield className="h-3 w-3 text-ink-950" aria-hidden="true" />
        </span>
      </div>

      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink-900">{user?.name}</p>
        <p className="truncate text-xs uppercase tracking-wide text-clay-700">{user?.role}</p>
      </div>
    </div>
  )

  const navigation = (
    <nav aria-label="Admin sections" className="p-3">
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to} className={navLinkClass}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )

  return (
    <div className="bg-ink-100">
      {/* --- Mobile bar. The panel used to be `md:flex hidden`, so on a phone
              the entire admin area rendered as a blank page. --- */}
      <div className="sticky top-header z-30 flex items-center justify-between border-b border-ink-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <FiShield className="h-4 w-4 text-clay-700" aria-hidden="true" />
          <span className="font-semibold text-ink-900">Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setNavOpen(true)}
          className="btn-secondary btn-sm"
          aria-expanded={navOpen}
        >
          <FiMenu className="h-4 w-4" aria-hidden="true" />
          Sections
        </button>
      </div>

      <div className="lg:flex">
        {/* --- Desktop sidebar --- */}
        <aside className="hidden w-64 shrink-0 border-r border-ink-200 bg-white lg:flex lg:flex-col">
          {profileCard}
          <div className="flex-1">{navigation}</div>

          {/* Was absolutely positioned inside a non-relative aside, so it
              floated over the nav links. Now it's just the last flex child. */}
          <div className="border-t border-ink-200 p-3">
            <button type="button" onClick={handleLogout} className="btn-secondary w-full">
              <FiLogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </aside>

        {/* --- Content --- */}
        <main className="min-h-[70vh] flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* --- Mobile drawer --- */}
      {navOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-ink-950/50"
            onClick={() => setNavOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin sections"
            className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ink-200 px-4 py-3">
              <span className="font-semibold text-ink-900">Admin</span>
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                aria-label="Close sections"
                className="rounded-full p-2 text-ink-600 transition-colors hover:bg-ink-100"
              >
                <FiX className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {profileCard}
            <div className="flex-1 overflow-y-auto">{navigation}</div>

            <div className="border-t border-ink-200 p-3">
              <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                <FiLogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminPanel
