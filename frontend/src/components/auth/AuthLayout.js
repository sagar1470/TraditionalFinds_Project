import React from 'react'
import { Link } from 'react-router-dom'
import { FiAward, FiLock, FiTruck } from 'react-icons/fi'

import Logo1 from '../../assest/Logo1.jpg'

const HIGHLIGHTS = [
  { icon: FiAward, text: 'Every piece made by hand, by a named artisan' },
  { icon: FiLock, text: 'Card payments handled end-to-end by Stripe' },
  { icon: FiTruck, text: 'Tracked delivery, packed to protect fragile craft' },
]

/**
 * Shared shell for sign in / sign up / password reset.
 *
 * The old auth pages were each `<section className="fixed inset-0 h-screen">`,
 * which lifted them out of the app layout and painted over the site header and
 * footer — so on /login there was no way to navigate anywhere. Signup went
 * further with `overflow-hidden`, so on a short screen the lower half of the
 * form was clipped and unreachable.
 *
 * This renders in normal document flow, so the header and footer stay put.
 */
const AuthLayout = ({ title, subtitle, children, footer, wide = false }) => (
  <div className="bg-ink-100">
    <div className="container-page py-10 md:py-16">
      <div
        className={`mx-auto overflow-hidden rounded-3xl border border-ink-200 bg-white shadow-card lg:grid ${
          wide ? 'max-w-5xl lg:grid-cols-[1fr,1.15fr]' : 'max-w-4xl lg:grid-cols-2'
        }`}
      >
        {/* --- Brand panel (desktop only) --- */}
        <aside className="relative hidden flex-col justify-between bg-clay-800 p-10 lg:flex">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img
                src={Logo1}
                alt=""
                className="h-10 w-10 rounded-full object-cover ring-1 ring-white/25"
              />
              <span className="font-display text-lg font-bold text-white">
                Traditional&nbsp;Finds
              </span>
            </Link>

            <h2 className="mt-10 text-2xl font-bold leading-snug text-white">
              A marketplace for work that takes time to make
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-clay-100">
              Handwoven textiles, clay and copper ware, folk instruments and cultural
              artefacts — sourced directly from the people who make them.
            </p>
          </div>

          <ul className="mt-10 space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-clay-50">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>

          <div
            className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-brass-500/10 blur-3xl"
            aria-hidden="true"
          />
        </aside>

        {/* --- Form panel --- */}
        <div className="p-6 sm:p-10">
          {/* Brand mark for small screens, where the aside is hidden */}
          <Link to="/" className="mb-8 inline-flex items-center gap-2.5 lg:hidden">
            <img
              src={Logo1}
              alt=""
              className="h-9 w-9 rounded-full object-cover ring-1 ring-ink-200"
            />
            <span className="font-display text-base font-bold text-ink-950">
              Traditional&nbsp;Finds
            </span>
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-ink-950 md:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-ink-600">{subtitle}</p>}

          <div className="mt-8">{children}</div>

          {footer && <div className="mt-8 border-t border-ink-200 pt-6">{footer}</div>}
        </div>
      </div>
    </div>
  </div>
)

export default AuthLayout
