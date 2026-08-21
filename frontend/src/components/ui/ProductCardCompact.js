import React, { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiPlus } from 'react-icons/fi'
import displayNPRCurrency from '../../helpers/displayCurrency'
import scrollTop from '../../helpers/scrollTop'
import addToCart from '../../helpers/addToCart'
import Context from '../../context'

/**
 * Wide, low-height card for quick-scan rows (image left, details right).
 *
 * Same data and behaviour as ProductCard, different density — used for the
 * "deal row" style sections so the page has some visual rhythm instead of an
 * unbroken wall of identical tiles.
 */
const ProductCardCompact = ({ product, className = '' }) => {
  const { fetchUserAddToCart } = useContext(Context)
  const [isAdding, setIsAdding] = useState(false)

  const price = Number(product?.price) || 0
  const sellingPrice = Number(product?.sellingPrice) || 0
  const hasDiscount = price > sellingPrice && sellingPrice > 0
  const discountPercent = hasDiscount ? Math.round(((price - sellingPrice) / price) * 100) : 0

  const handleAddToCart = async (e) => {
    setIsAdding(true)
    try {
      await addToCart(e, product?._id)
      await fetchUserAddToCart?.()
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <article
      className={`card-interactive group relative flex h-32 overflow-hidden sm:h-36 ${className}`}
    >
      <div className="relative w-32 shrink-0 overflow-hidden bg-ink-100 sm:w-36">
        <img
          src={product?.productImage?.[0]}
          alt={product?.productName || 'Product'}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out-soft group-hover:scale-105"
        />
        {hasDiscount && (
          <span className="badge-discount absolute left-2 top-2 px-2 py-0.5 text-[10px]">
            {discountPercent}%
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between p-3">
        <div className="min-w-0">
          <h3 className="font-sans text-sm font-semibold leading-snug text-ink-900">
            <Link
              to={`/product/${product?._id}`}
              onClick={scrollTop}
              className="line-clamp-2 transition-colors hover:text-clay-700 after:absolute after:inset-0 after:content-['']"
            >
              {product?.productName}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-xs capitalize text-ink-500">{product?.category}</p>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-ink-950">
              {displayNPRCurrency(sellingPrice)}
            </p>
            {hasDiscount && (
              <p className="truncate text-xs text-ink-400 line-through">
                {displayNPRCurrency(price)}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isAdding}
            aria-label={`Add ${product?.productName} to cart`}
            className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-clay-700 text-white transition-colors hover:bg-clay-800 disabled:opacity-50"
          >
            <FiPlus className={`h-4 w-4 ${isAdding ? 'animate-pulse' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  )
}

export default ProductCardCompact
