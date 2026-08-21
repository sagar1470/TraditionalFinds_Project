import React, { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiShoppingBag } from 'react-icons/fi'
import displayNPRCurrency from '../../helpers/displayCurrency'
import productCategory from '../../helpers/productCategory'
import scrollTop from '../../helpers/scrollTop'
import addToCart from '../../helpers/addToCart'
import Context from '../../context'
import Rating from './Rating'

const categoryLabel = (value) =>
  productCategory.find((c) => c.value === value)?.label || value

/**
 * The single product card used by every listing surface (home rails, search,
 * category results, recommendations).
 *
 * Two things worth noting about the markup:
 *
 * 1. The old cards nested a <button> inside a <Link>, which is invalid HTML and
 *    relied on preventDefault to stop navigation. Here the card is an <article>
 *    and the link is "stretched" over it with an ::after overlay, so the whole
 *    card is clickable while the Add to Cart button remains a real sibling button.
 * 2. Discount is derived from the actual price fields instead of being decorative.
 */
const ProductCard = ({ product, className = '' }) => {
  const { fetchUserAddToCart } = useContext(Context)
  const [isAdding, setIsAdding] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)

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
      className={`card-interactive group relative flex h-full flex-col overflow-hidden ${className}`}
    >
      {/* --- Image ------------------------------------------------------- */}
      <div className="relative aspect-[4/3] overflow-hidden bg-ink-100">
        {imageFailed ? (
          <div className="flex h-full w-full items-center justify-center text-ink-400">
            <FiShoppingBag className="h-8 w-8" aria-hidden="true" />
          </div>
        ) : (
          <img
            src={product?.productImage?.[0]}
            alt={product?.productName || 'Product'}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out-soft group-hover:scale-105"
          />
        )}

        {hasDiscount && (
          <span className="badge-discount absolute left-3 top-3">{discountPercent}% off</span>
        )}

        <span className="badge-soft absolute right-3 top-3 max-w-[60%] truncate capitalize">
          {product?.category}
        </span>
      </div>

      {/* --- Body -------------------------------------------------------- */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-sans text-base font-semibold leading-snug text-ink-900">
          <Link
            to={`/product/${product?._id}`}
            onClick={scrollTop}
            className="line-clamp-2 transition-colors hover:text-clay-700 after:absolute after:inset-0 after:content-['']"
          >
            {product?.productName}
          </Link>
        </h3>

        <p className="mt-1 truncate text-xs text-ink-500">{categoryLabel(product?.category)}</p>

        <div className="mt-2">
          <Rating value={product?.rating} count={product?.reviewCount} />
        </div>

        {/* Price sits at the bottom so cards of differing title length align */}
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-lg font-bold text-ink-950">
              {displayNPRCurrency(sellingPrice)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-ink-400 line-through">
                {displayNPRCurrency(price)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isAdding}
            aria-label={`Add ${product?.productName} to cart`}
            className="btn-primary relative z-10 mt-3 w-full"
          >
            <FiShoppingBag className="h-4 w-4" aria-hidden="true" />
            {isAdding ? 'Adding…' : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
