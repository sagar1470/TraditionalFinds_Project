import React, { useCallback, useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import {
  FiChevronRight,
  FiCreditCard,
  FiMessageSquare,
  FiRotateCcw,
  FiShoppingBag,
  FiTruck,
} from 'react-icons/fi'

import SummaryApi from '../common'
import displayNPRCurrency from '../helpers/displayCurrency'
import productCategory from '../helpers/productCategory'
import addToCart from '../helpers/addToCart'
import Context from '../context'
import RecommandedProduct from '../components/RecommandedProduct'
import Rating from '../components/ui/Rating'
import defaultAvatar from '../assest/defaultprofilepic.jpeg'
import { fetchWithAuth } from '../helpers/authToken'

const categoryLabel = (value) =>
  productCategory.find((category) => category.value === value)?.label || value

const DELIVERY_POINTS = [
  { icon: FiTruck, text: 'Tracked delivery, packed to protect fragile craft' },
  { icon: FiCreditCard, text: 'Card payment handled securely by Stripe' },
  { icon: FiRotateCcw, text: 'Contact us within 7 days if anything arrives damaged' },
]

const ProductDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { fetchUserAddToCart } = useContext(Context)
  const user = useSelector((state) => state?.user?.user)

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeImage, setActiveImage] = useState('')
  const [busyAction, setBusyAction] = useState('')

  const [zoom, setZoom] = useState({ active: false, x: 0, y: 0 })

  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [postingComment, setPostingComment] = useState(false)
  const [loadingComments, setLoadingComments] = useState(true)

  /* --- Product ------------------------------------------------------------ */
  useEffect(() => {
    let cancelled = false
    setLoading(true)

    const fetchProduct = async () => {
      try {
        const response = await fetchWithAuth(SummaryApi.productDetails.url, {
          method: SummaryApi.productDetails.method,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ productId: id }),
        })
        const result = await response.json()

        if (cancelled) return
        setProduct(result?.data || null)
        setActiveImage(result?.data?.productImage?.[0] || '')
      } catch (error) {
        if (!cancelled) setProduct(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchProduct()
    return () => {
      cancelled = true
    }
  }, [id])

  /* --- Comments -----------------------------------------------------------
     These now load with the page. Previously they were hidden behind a
     "Show All Comments" button, so reviews were invisible by default. */
  const fetchComments = useCallback(async () => {
    setLoadingComments(true)
    try {
      const response = await fetchWithAuth(SummaryApi.GetComment.url, {
        method: SummaryApi.GetComment.method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ productId: id }),
      })
      const result = await response.json()
      setComments(Array.isArray(result?.data) ? result.data : [])
    } catch (error) {
      setComments([])
    } finally {
      setLoadingComments(false)
    }
  }, [id])

  useEffect(() => {
    fetchComments()
  }, [fetchComments])

  const handlePostComment = async (e) => {
    e.preventDefault()
    const content = commentText.trim()
    if (!content) return

    setPostingComment(true)
    try {
      const response = await fetchWithAuth(SummaryApi.AddComment.url, {
        method: SummaryApi.AddComment.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content, productId: id }),
      })
      const result = await response.json()

      // Replaces the browser alert() the old page used for every outcome
      if (result?.success) {
        toast.success(result.message || 'Comment posted')
        setCommentText('')
        await fetchComments()
      } else {
        toast.error(result?.message || 'Could not post your comment')
      }
    } catch (error) {
      toast.error('Network error. Please try again.')
    } finally {
      setPostingComment(false)
    }
  }

  /* --- Cart --------------------------------------------------------------- */
  const handleAddToCart = async (e) => {
    setBusyAction('cart')
    try {
      await addToCart(e, product?._id)
      await fetchUserAddToCart?.()
    } finally {
      setBusyAction('')
    }
  }

  const handleBuyNow = async (e) => {
    setBusyAction('buy')
    try {
      await addToCart(e, product?._id)
      await fetchUserAddToCart?.()
      navigate('/cart-product')
    } finally {
      setBusyAction('')
    }
  }

  /* --- Desktop zoom ------------------------------------------------------- */
  const handleZoomMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
    setZoom({
      active: true,
      x: (e.clientX - left) / width,
      y: (e.clientY - top) / height,
    })
  }

  const price = Number(product?.price) || 0
  const sellingPrice = Number(product?.sellingPrice) || 0
  const hasDiscount = price > sellingPrice && sellingPrice > 0
  const discountPercent = hasDiscount ? Math.round(((price - sellingPrice) / price) * 100) : 0

  /* --- Loading ------------------------------------------------------------ */
  if (loading) {
    return (
      <div className="container-page py-8 md:py-10">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="skeleton aspect-square w-full rounded-2xl" />
          <div className="space-y-4">
            <div className="skeleton h-4 w-32" />
            <div className="skeleton h-9 w-4/5" />
            <div className="skeleton h-4 w-40" />
            <div className="skeleton h-10 w-52" />
            <div className="skeleton h-12 w-full max-w-sm rounded-full" />
            <div className="skeleton h-24 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (!product?._id) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-bold text-ink-950">Product not available</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink-600">
          This item may have been removed or the link is incorrect.
        </p>
        <Link to="/product-category" className="btn-primary mt-6">
          Browse the catalogue
        </Link>
      </div>
    )
  }

  return (
    <div className="container-page py-6 md:py-10">
      {/* --- Breadcrumb --- */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-500">
          <li>
            <Link to="/" className="transition-colors hover:text-clay-700">
              Home
            </Link>
          </li>
          <FiChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li>
            <Link
              to={`/product-category?category=${product.category}`}
              className="transition-colors hover:text-clay-700"
            >
              {categoryLabel(product.category)}
            </Link>
          </li>
          <FiChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li aria-current="page" className="max-w-[16rem] truncate font-medium text-ink-800">
            {product.productName}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* ================= Gallery ================= */}
        <div className="flex flex-col-reverse gap-4 lg:flex-row">
          {/* Thumbnails — now real buttons, so they work by keyboard.
              The old version only responded to mouseEnter on a div. */}
          {product.productImage?.length > 1 && (
            <ul className="no-scrollbar flex gap-3 overflow-x-auto lg:flex-col lg:overflow-y-auto">
              {product.productImage.map((imageURL, index) => (
                <li key={imageURL} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveImage(imageURL)}
                    onMouseEnter={() => setActiveImage(imageURL)}
                    aria-label={`View image ${index + 1} of ${product.productImage.length}`}
                    aria-current={activeImage === imageURL}
                    className={`block h-20 w-20 overflow-hidden rounded-xl border-2 bg-white transition-colors ${
                      activeImage === imageURL
                        ? 'border-clay-600'
                        : 'border-ink-200 hover:border-ink-400'
                    }`}
                  >
                    <img
                      src={imageURL}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="relative flex-1">
            <div
              className="relative aspect-square overflow-hidden rounded-2xl border border-ink-200 bg-white"
              onMouseMove={handleZoomMove}
              onMouseLeave={() => setZoom((z) => ({ ...z, active: false }))}
            >
              <img
                src={activeImage}
                alt={product.productName}
                className="h-full w-full object-contain p-4"
              />

              {hasDiscount && (
                <span className="badge-discount absolute left-4 top-4">
                  {discountPercent}% off
                </span>
              )}
            </div>

            {/* Magnifier panel, desktop only */}
            {zoom.active && (
              <div
                className="pointer-events-none absolute left-full top-0 z-20 ml-4 hidden h-80 w-80 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card-hover xl:block"
                style={{
                  backgroundImage: `url(${activeImage})`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: '200%',
                  backgroundPosition: `${zoom.x * 100}% ${zoom.y * 100}%`,
                }}
                aria-hidden="true"
              />
            )}
          </div>
        </div>

        {/* ================= Details ================= */}
        <div>
          {product.sellerName && (
            <p className="badge-neutral mb-3 inline-flex">
              Sold by {product.sellerName}
              {product.shopName ? ` · ${product.shopName}` : ''}
            </p>
          )}

          <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink-950 md:text-4xl">
            {product.productName}
          </h1>

          <Link
            to={`/product-category?category=${product.category}`}
            className="mt-2 inline-block text-sm text-ink-500 transition-colors hover:text-clay-700"
          >
            {categoryLabel(product.category)}
          </Link>

          <div className="mt-3">
            <Rating value={product.rating} count={comments.length} size="lg" />
          </div>

          {/* --- Price --- */}
          <div className="mt-6 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-bold text-ink-950 md:text-4xl">
              {displayNPRCurrency(sellingPrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-lg text-ink-400 line-through">
                  {displayNPRCurrency(price)}
                </span>
                <span className="text-sm font-semibold text-emerald-700">
                  You save {displayNPRCurrency(price - sellingPrice)}
                </span>
              </>
            )}
          </div>

          {/* --- Actions --- */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={Boolean(busyAction)}
              className="btn-primary btn-lg flex-1 justify-center"
            >
              {busyAction === 'buy' ? 'Adding…' : 'Buy now'}
            </button>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={Boolean(busyAction)}
              className="btn-secondary btn-lg flex-1 justify-center"
            >
              <FiShoppingBag className="h-4 w-4" aria-hidden="true" />
              {busyAction === 'cart' ? 'Adding…' : 'Add to cart'}
            </button>
          </div>

          {/* --- Reassurance --- */}
          <ul className="mt-7 space-y-3 border-t border-ink-200 pt-6">
            {DELIVERY_POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-ink-600">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-clay-600" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>

          {/* --- Description --- */}
          {product.description && (
            <div className="mt-7 border-t border-ink-200 pt-6">
              <h2 className="font-sans text-base font-semibold text-ink-950">
                About this piece
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700">
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ================= Comments ================= */}
      <section aria-labelledby="comments-heading" className="mt-16 max-w-3xl">
        <h2
          id="comments-heading"
          className="flex items-center gap-2 text-xl font-semibold text-ink-950"
        >
          <FiMessageSquare className="h-5 w-5 text-clay-600" aria-hidden="true" />
          Questions &amp; comments
          {comments.length > 0 && (
            <span className="badge-neutral font-normal">{comments.length}</span>
          )}
        </h2>

        {/* The old form sat on top of a photographic background image, which
            made the text hard to read. Plain surface instead. */}
        {user?._id ? (
          <form onSubmit={handlePostComment} className="card mt-5 p-4">
            <label htmlFor="comment" className="label">
              Leave a comment
            </label>
            <textarea
              id="comment"
              rows={3}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Ask about materials, dimensions, or delivery…"
              className="input resize-y"
              maxLength={1000}
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-ink-500">{commentText.length}/1000</span>
              <button
                type="submit"
                disabled={postingComment || !commentText.trim()}
                className="btn-primary"
              >
                {postingComment ? 'Posting…' : 'Post comment'}
              </button>
            </div>
          </form>
        ) : (
          <div className="card mt-5 flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-600">Sign in to ask a question about this piece.</p>
            <Link to="/login" className="btn-primary btn-sm shrink-0">
              Sign in
            </Link>
          </div>
        )}

        {/* --- Thread --- */}
        <div className="mt-6">
          {loadingComments && (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="card flex gap-3 p-4">
                  <div className="skeleton h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-3.5 w-28" />
                    <div className="skeleton h-3 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loadingComments && comments.length === 0 && (
            <p className="rounded-xl border border-dashed border-ink-300 px-4 py-8 text-center text-sm text-ink-500">
              No comments yet. Be the first to ask about this piece.
            </p>
          )}

          {!loadingComments && comments.length > 0 && (
            <ul className="space-y-3">
              {comments.map((comment, index) => {
                const isAdmin = comment.role?.toLowerCase() === 'admin'

                return (
                  <li
                    key={comment?._id || index}
                    className={`card flex gap-3 p-4 ${
                      isAdmin ? 'border-clay-200 bg-clay-50' : ''
                    }`}
                  >
                    <img
                      src={comment?.profilePic || defaultAvatar}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900">
                        {comment?.createdBy || 'Anonymous'}
                        {isAdmin && (
                          <span className="badge bg-clay-700 text-white">Seller</span>
                        )}
                      </p>
                      <p className="mt-1 break-words text-sm leading-relaxed text-ink-700">
                        {comment?.content}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      {/* ================= Recommendations ================= */}
      {product.category && (
        <div className="mt-16">
          <RecommandedProduct
            category={product.category}
            heading="More from this craft"
            currentProductId={product._id}
          />
        </div>
      )}
    </div>
  )
}

export default ProductDetails
