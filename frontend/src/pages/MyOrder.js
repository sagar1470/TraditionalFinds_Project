import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { loadStripe } from '@stripe/stripe-js'
import { toast } from 'react-toastify'
import moment from 'moment'
import {
  FiCheckCircle,
  FiChevronRight,
  FiClock,
  FiLock,
  FiMail,
  FiMapPin,
  FiPackage,
  FiPhone,
  FiSearch,
  FiShoppingBag,
  FiUser,
} from 'react-icons/fi'

import SummaryApi from '../common'
import Context from '../context'
import displayNPRCurrency from '../helpers/displayCurrency'
import EmptyState from '../components/ui/EmptyState'
import { fetchWithAuth } from '../helpers/authToken'

/* GET /api/myorder reads orderRequestModel, which holds every order the customer
   has placed — paid or not. Fields: BuyerName, BuyerEmail, address, BuyerCity,
   phone_no, orderQty, TotalPrice, orderDetails, plus the payment linkage
   (paymentStatus, paidAt, paymentId, orderId) that fulfilment writes.

   One list, newest first, containing everything: an order placed but not paid for
   sits alongside a paid one, distinguished by its tag. "Pay securely" is rendered
   only on the unpaid ones. */

const orderReference = (id = '') => (id ? `#${String(id).slice(-8).toUpperCase()}` : '#—')

/* Anything not explicitly "paid" counts as unpaid. Records written before the
   paymentStatus field existed have no value stored at all, so testing for "paid"
   rather than for "pending" is what keeps them visible. */
const isPaid = (order) => order?.paymentStatus === 'paid'

const orderTime = (order) => new Date(order?.createdAt || 0).getTime()

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Not paid' },
  { value: 'paid', label: 'Paid' },
]

/* Comparators declared once instead of branching inside the sort callback. Each
   falls back to newest-first so the order stays stable on a tie. */
const SORT_OPTIONS = [
  {
    value: 'newest',
    label: 'Newest first',
    compare: (a, b) => orderTime(b) - orderTime(a),
  },
  {
    value: 'oldest',
    label: 'Oldest first',
    compare: (a, b) => orderTime(a) - orderTime(b),
  },
  {
    value: 'unpaidFirst',
    label: 'Not paid first',
    // false - true === -1, so an unpaid order sorts ahead of a paid one
    compare: (a, b) => isPaid(a) - isPaid(b) || orderTime(b) - orderTime(a),
  },
]

const PaymentStatusBadge = ({ paid }) => {
  const Icon = paid ? FiCheckCircle : FiClock

  return (
    <span
      className={`badge ${paid ? 'bg-emerald-100 text-emerald-800' : 'bg-brass-100 text-brass-900'}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {paid ? 'Paid' : 'Not paid'}
    </span>
  )
}

/* orderDetails is a plain Array on the schema — a snapshot of the products at
   order time rather than a live reference, and it can be missing or partial on
   older records. Every read is guarded: an earlier version read
   product.productId.productImage[0] unguarded, so one malformed item threw and
   blanked the whole page. */
const OrderItem = ({ item }) => {
  const product = item?.productId || {}
  const [imageFailed, setImageFailed] = useState(false)
  const quantity = Number(item?.quantity) || 0
  const unitPrice = Number(product?.sellingPrice) || 0
  const image = product?.productImage?.[0]

  return (
    <li className="flex gap-4 py-4 first:pt-0 last:pb-0">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-ink-200 bg-ink-100">
        {image && !imageFailed ? (
          <img
            src={image}
            alt={product?.productName || 'Product'}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-ink-400">
            <FiShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink-900">
              {product?.productName || 'Item no longer available'}
            </p>
            {product?.shopName && (
              <p className="mt-0.5 truncate text-xs text-ink-500">Sold by {product.shopName}</p>
            )}
          </div>

          <p className="shrink-0 text-sm font-bold text-ink-950">
            {displayNPRCurrency(unitPrice * quantity)}
          </p>
        </div>

        <p className="mt-2 text-xs text-ink-500">
          {quantity} × {displayNPRCurrency(unitPrice)}
        </p>
      </div>
    </li>
  )
}

const DetailRow = ({ icon: Icon, label, value }) => {
  if (!value) return null

  return (
    <div className="flex gap-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs text-ink-500">{label}</dt>
        <dd className="break-words text-sm font-medium text-ink-800">{value}</dd>
      </div>
    </div>
  )
}

const OrderSkeleton = () => (
  <div className="card overflow-hidden" aria-hidden="true">
    <div className="flex items-center justify-between gap-4 border-b border-ink-200 bg-ink-50 px-5 py-4">
      <div className="space-y-2">
        <div className="skeleton h-3.5 w-28" />
        <div className="skeleton h-3 w-40" />
      </div>
      <div className="skeleton h-5 w-24" />
    </div>
    <div className="space-y-4 p-5">
      {Array.from({ length: 2 }).map((_, index) => (
        <div key={index} className="flex gap-4">
          <div className="skeleton h-20 w-20 rounded-xl" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="skeleton h-3.5 w-2/3" />
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-3 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  </div>
)

const MyOrder = () => {
  const user = useSelector((state) => state?.user?.user)
  const { authChecked } = useContext(Context)

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  // Scoped to one order id rather than a shared boolean, so only the button that
  // was pressed shows a busy state
  const [payingId, setPayingId] = useState('')

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetchWithAuth(SummaryApi.UserOrder.url, {
        method: SummaryApi.UserOrder.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
      })
      const result = await response.json()

      if (result?.success) {
        setOrders(Array.isArray(result.data) ? result.data : [])
      } else {
        setOrders([])
        toast.error(result?.message || 'Could not load your orders')
      }
    } catch (error) {
      setOrders([])
      toast.error('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  /* Wait for the session check before calling a protected endpoint. Firing it
     while `user` is still null produced a guaranteed 401 and an error toast on
     every visit for signed-out visitors. */
  useEffect(() => {
    if (!authChecked) return

    if (!user?._id) {
      setOrders([])
      setLoading(false)
      return
    }

    fetchOrders()
  }, [authChecked, user?._id, fetchOrders])

  /* --- Pay for an order that was placed but never paid for -----------------
   * Charges the items stored on the order itself rather than whatever happens to
   * be in the cart now, so the customer pays for the order in front of them.
   * Passing orderRequestId is what lets fulfilment mark this exact order paid,
   * which is what flips its tag on return.
   * ----------------------------------------------------------------------- */
  const handlePayNow = async (order) => {
    const publishableKey = process.env.REACT_APP_STRIPE_PUBLIC_KEY

    if (!publishableKey) {
      toast.error('Payments are not configured. Please contact support.')
      return
    }

    const items = Array.isArray(order?.orderDetails) ? order.orderDetails : []

    if (items.length === 0) {
      toast.error(
        'The items for this order were not saved, so it cannot be paid for here. Please add them to your cart again.'
      )
      return
    }

    setPayingId(order._id)
    try {
      const stripe = await loadStripe(publishableKey)
      const response = await fetchWithAuth(SummaryApi.payment.url, {
        method: SummaryApi.payment.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cartItems: items, orderRequestId: order._id }),
      })
      const result = await response.json()

      if (result?.id) {
        await stripe.redirectToCheckout({ sessionId: result.id })
      } else {
        toast.error(result?.message || 'Could not start checkout. Please try again.')
      }
    } catch (error) {
      toast.error('Could not reach the payment provider. Please try again.')
    } finally {
      setPayingId('')
    }
  }

  const counts = useMemo(() => {
    const paid = orders.filter(isPaid).length
    return { all: orders.length, paid, pending: orders.length - paid }
  }, [orders])

  /* Filtering and sorting are client-side: every order is already loaded, so a
     round trip to reorder a short list would only add latency. */
  const visibleOrders = useMemo(() => {
    const filtered =
      statusFilter === 'all'
        ? orders
        : orders.filter((order) => (statusFilter === 'paid' ? isPaid(order) : !isPaid(order)))

    const { compare } = SORT_OPTIONS.find((option) => option.value === sortBy) || SORT_OPTIONS[0]

    // Copy first: Array.prototype.sort mutates, and `orders` is state
    return [...filtered].sort(compare)
  }, [orders, statusFilter, sortBy])

  const isLoading = !authChecked || loading
  const orderCount = orders.length
  const visibleCount = visibleOrders.length

  return (
    <div className="container-page pb-12 pt-4 md:pb-16 md:pt-6">
      <nav aria-label="Breadcrumb" className="mb-2">
        <ol className="flex items-center gap-1.5 text-xs text-ink-500">
          <li>
            <Link to="/" className="transition-colors hover:text-clay-700">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <FiChevronRight className="h-3.5 w-3.5" />
          </li>
          <li className="font-medium text-ink-700" aria-current="page">
            My orders
          </li>
        </ol>
      </nav>

      <header className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950 md:text-3xl">My orders</h1>
        {!isLoading && orderCount > 0 && (
          <p className="text-sm text-ink-500" aria-live="polite">
            {visibleCount === orderCount
              ? `${orderCount} ${orderCount === 1 ? 'order' : 'orders'}`
              : `Showing ${visibleCount} of ${orderCount} orders`}
          </p>
        )}
      </header>

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <OrderSkeleton key={index} />
          ))}
        </div>
      )}

      {!isLoading && !user?._id && (
        <EmptyState
          icon={FiUser}
          title="Sign in to see your orders"
          description="Your order history is tied to your account."
          actionLabel="Sign in"
          actionTo="/login"
        />
      )}

      {!isLoading && user?._id && orderCount === 0 && (
        <EmptyState
          icon={FiPackage}
          title="No orders yet"
          description="Once you place an order, it will show up here with its delivery details."
          actionLabel="Browse products"
          actionTo="/product-category"
        />
      )}

      {/* --- Filter and sort --- */}
      {!isLoading && orderCount > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <div
            role="group"
            aria-label="Filter orders by payment status"
            className="flex flex-wrap gap-1 rounded-full border border-ink-200 bg-white p-1"
          >
            {STATUS_FILTERS.map(({ value, label }) => {
              const active = statusFilter === value

              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatusFilter(value)}
                  aria-pressed={active}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-clay-700 text-white'
                      : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900'
                  }`}
                >
                  {label}
                  <span className={active ? 'text-white/80' : 'text-ink-400'}>
                    {' '}
                    ({counts[value]})
                  </span>
                </button>
              )
            })}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="order-sort" className="shrink-0 text-xs font-medium text-ink-600">
              Sort by
            </label>
            <select
              id="order-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input w-auto py-2 text-xs"
            >
              {SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Orders exist, but none match the current filter */}
      {!isLoading && orderCount > 0 && visibleCount === 0 && (
        <EmptyState
          icon={FiSearch}
          title="No orders match this filter"
          description={
            statusFilter === 'paid'
              ? "You don't have any paid orders yet."
              : 'Every one of your orders has been paid for.'
          }
          actionLabel="Show all orders"
          onAction={() => setStatusFilter('all')}
        />
      )}

      {!isLoading && visibleCount > 0 && (
        <ul className="space-y-4">
          {visibleOrders.map((order) => {
            const paid = isPaid(order)
            const items = Array.isArray(order?.orderDetails) ? order.orderDetails : []
            const itemCount = items.length
            const cityAndRegion = [order?.BuyerCity, order?.address].filter(Boolean).join(', ')
            const isPayingThis = payingId === order._id

            return (
              <li key={order._id}>
                <article
                  className={`card overflow-hidden ${paid ? '' : 'border-brass-200'}`}
                >
                  {/* --- Summary bar --- */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b px-5 py-4 ${
                      paid ? 'border-ink-200 bg-ink-50' : 'border-brass-200 bg-brass-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h2 className="font-semibold text-ink-950">
                          Order {orderReference(order?._id)}
                        </h2>
                        <PaymentStatusBadge paid={paid} />
                      </div>
                      <p className="mt-0.5 text-xs text-ink-500">
                        Placed {moment(order?.createdAt).format('D MMM YYYY, h:mm A')}
                        {paid && order?.paidAt
                          ? ` · Paid ${moment(order.paidAt).format('D MMM YYYY')}`
                          : ''}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-ink-500">Total</p>
                      <p className="text-lg font-bold leading-tight text-ink-950">
                        {displayNPRCurrency(Number(order?.TotalPrice) || 0)}
                      </p>
                    </div>
                  </div>

                  {/* --- Payment action, unpaid orders only --- */}
                  {!paid && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-4">
                      <p className="flex items-start gap-2 text-xs text-ink-600">
                        <FiLock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Card details are handled by Stripe. We never see or store them.
                      </p>

                      <button
                        type="button"
                        onClick={() => handlePayNow(order)}
                        disabled={isPayingThis}
                        className="btn-primary btn-sm shrink-0"
                      >
                        <FiLock className="h-3.5 w-3.5" aria-hidden="true" />
                        {isPayingThis ? 'Redirecting…' : 'Pay securely'}
                      </button>
                    </div>
                  )}

                  <div className="p-5">
                    {/* --- Items --- */}
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">
                      {itemCount > 0
                        ? `Items (${itemCount})`
                        : `Items (${Number(order?.orderQty) || 0})`}
                    </h3>

                    {itemCount > 0 ? (
                      <ul className="divide-y divide-ink-200">
                        {items.map((item, index) => (
                          <OrderItem key={item?._id || index} item={item} />
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-ink-500">
                        Item details were not saved with this order.
                      </p>
                    )}

                    {/* --- Delivery --- */}
                    <div className="mt-5 border-t border-ink-200 pt-5">
                      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">
                        Delivery details
                      </h3>
                      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <DetailRow icon={FiUser} label="Recipient" value={order?.BuyerName} />
                        <DetailRow icon={FiMail} label="Email" value={order?.BuyerEmail} />
                        <DetailRow icon={FiPhone} label="Phone" value={order?.phone_no} />
                        <DetailRow icon={FiMapPin} label="Address" value={cityAndRegion} />
                      </dl>
                    </div>
                  </div>
                </article>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default MyOrder
