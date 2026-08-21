import React from 'react'
import { Link } from 'react-router-dom'
import {
  FiFacebook,
  FiInstagram,
  FiMail,
  FiMapPin,
  FiPhone,
  FiTwitter,
} from 'react-icons/fi'

import Logo1 from '../assest/Logo1.jpg'
import productCategory from '../helpers/productCategory'

const Footer = () => {
  const year = new Date().getFullYear()

  // A handful of the most representative categories — the full list lives in the header nav
  const featuredCategories = productCategory.slice(0, 6)

  const socials = [
    { label: 'Facebook', icon: FiFacebook, href: 'https://facebook.com' },
    { label: 'Instagram', icon: FiInstagram, href: 'https://instagram.com' },
    { label: 'Twitter', icon: FiTwitter, href: 'https://twitter.com' },
  ]

  return (
    <footer className="mt-16 border-t border-ink-200 bg-white">
      <div className="container-page py-12 md:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* --- Brand --- */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src={Logo1}
                alt=""
                className="h-10 w-10 rounded-full object-cover ring-1 ring-ink-200"
              />
              <span className="font-display text-lg font-bold tracking-tight text-ink-950">
                Traditional&nbsp;Finds
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-600">
              A curated marketplace for authentic handmade crafts — sourced directly from
              artisans who have carried these traditions for generations.
            </p>

            <ul className="mt-5 flex gap-2">
              {socials.map(({ label, icon: Icon, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-200 text-ink-600 transition-colors hover:border-clay-600 hover:bg-clay-50 hover:text-clay-700"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* --- Shop --- */}
          <nav aria-labelledby="footer-shop">
            <h2
              id="footer-shop"
              className="font-sans text-sm font-semibold uppercase tracking-wide text-ink-950"
            >
              Shop
            </h2>
            <ul className="mt-4 space-y-2.5">
              {featuredCategories.map((category) => (
                <li key={category.value}>
                  <Link
                    to={`/product-category?category=${category.value}`}
                    className="text-sm text-ink-600 transition-colors hover:text-clay-700"
                  >
                    {category.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/product-category"
                  className="text-sm font-semibold text-clay-700 transition-colors hover:text-clay-800"
                >
                  View all categories
                </Link>
              </li>
            </ul>
          </nav>

          {/* --- Account --- */}
          <nav aria-labelledby="footer-account">
            <h2
              id="footer-account"
              className="font-sans text-sm font-semibold uppercase tracking-wide text-ink-950"
            >
              Your account
            </h2>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link
                  to="/myorder"
                  className="text-sm text-ink-600 transition-colors hover:text-clay-700"
                >
                  My orders
                </Link>
              </li>
              <li>
                <Link
                  to="/paid-order"
                  className="text-sm text-ink-600 transition-colors hover:text-clay-700"
                >
                  Payment history
                </Link>
              </li>
              <li>
                <Link
                  to="/cart-product"
                  className="text-sm text-ink-600 transition-colors hover:text-clay-700"
                >
                  Shopping cart
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="text-sm text-ink-600 transition-colors hover:text-clay-700"
                >
                  Sign in
                </Link>
              </li>
              <li>
                <Link
                  to="/signup"
                  className="text-sm text-ink-600 transition-colors hover:text-clay-700"
                >
                  Create an account
                </Link>
              </li>
            </ul>
          </nav>

          {/* --- Contact --- */}
          <div>
            <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-ink-950">
              Get in touch
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-ink-600">
              <li className="flex items-start gap-2.5">
                <FiMapPin className="mt-0.5 h-4 w-4 shrink-0 text-clay-600" aria-hidden="true" />
                Kathmandu, Nepal
              </li>
              <li className="flex items-start gap-2.5">
                <FiMail className="mt-0.5 h-4 w-4 shrink-0 text-clay-600" aria-hidden="true" />
                <a
                  href="mailto:support@traditionalfinds.com"
                  className="transition-colors hover:text-clay-700"
                >
                  support@traditionalfinds.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <FiPhone className="mt-0.5 h-4 w-4 shrink-0 text-clay-600" aria-hidden="true" />
                <a href="tel:+977015550100" className="transition-colors hover:text-clay-700">
                  +977 01 555 0100
                </a>
              </li>
            </ul>

            <p className="mt-5 text-xs text-ink-500">
              Support hours: Sun–Fri, 10:00–18:00 (NPT)
            </p>
          </div>
        </div>
      </div>

      {/* --- Legal bar --- */}
      <div className="border-t border-ink-200">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 sm:flex-row">
          <p className="text-xs text-ink-500">
            © {year} Traditional Finds. All rights reserved.
          </p>
          <p className="text-xs text-ink-500">
            Secure payments processed by <span className="font-semibold text-ink-700">Stripe</span>
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
