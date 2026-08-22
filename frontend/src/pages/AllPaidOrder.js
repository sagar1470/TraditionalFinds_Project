import React, { useCallback, useEffect, useMemo, useState } from 'react'
import moment from 'moment'
import { toast } from 'react-toastify'
import { FiCreditCard, FiSearch, FiTruck } from 'react-icons/fi'

import SummaryApi from '../common'
import displayNPRCurrency from '../helpers/displayCurrency'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import { fetchWithAuth } from '../helpers/authToken'

const PaymentStatusBadge = ({ status }) => {
  const normalised = (status || '').toLowerCase()
  const style =
    normalised === 'succeeded' || normalised === 'paid'
      ? 'bg-emerald-100 text-emerald-800'
      : normalised === 'pending'
        ? 'bg-brass-100 text-brass-900'
        : 'bg-red-100 text-red-800'

  return <span className={`badge ${style}`}>{status || 'unknown'}</span>
}

const AllPaidOrder = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetchWithAuth(SummaryApi.AllOrder.url, {
        method: SummaryApi.AllOrder.method,
        credentials: 'include',
      })
      const result = await response.json()
      setOrders(Array.isArray(result?.data) ? result.data : [])
    } catch (error) {
      toast.error('Could not load transactions')
      setOrders([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return orders
    return orders.filter(
      (order) =>
        order?.email?.toLowerCase().includes(term) ||
        order?.customerName?.toLowerCase().includes(term)
    )
  }, [orders, query])

  const totalRevenue = useMemo(
    () => orders.reduce((sum, order) => sum + (Number(order?.totalAmount) || 0), 0),
    [orders]
  )

  return (
    <div>
      <PageHeader
        title="Transactions"
        description="Completed Stripe payments, most recent first."
        meta={loading ? undefined : `${orders.length} paid · ${displayNPRCurrency(totalRevenue)}`}
        actions={
          orders.length > 0 && (
            <div className="relative">
              <label htmlFor="txn-search" className="sr-only">
                Search transactions
              </label>
              <FiSearch
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden="true"
              />
              <input
                id="txn-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by customer"
                className="input w-full pl-10 sm:w-72"
              />
            </div>
          )
        }
      />

      {loading && (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="card p-5" aria-hidden="true">
              <div className="skeleton h-4 w-56" />
              <div className="mt-4 space-y-3">
                <div className="skeleton h-20 w-full rounded-xl" />
                <div className="skeleton h-20 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && orders.length === 0 && (
        <EmptyState
          icon={FiCreditCard}
          title="No transactions yet"
          description="Completed payments will be listed here with their Stripe status and shipping details."
        />
      )}

      {!loading && orders.length > 0 && filtered.length === 0 && (
        <EmptyState
          icon={FiSearch}
          title={`Nothing matches “${query}”`}
          description="Try another customer name or email address."
          actionLabel="Clear search"
          onAction={() => setQuery('')}
        />
      )}

      {!loading && filtered.length > 0 && (
        <ul className="space-y-5">
          {filtered.map((order, index) => (
            <li key={order?._id || `${order?.userId}-${index}`} className="card overflow-hidden">
              {/* --- Order header --- */}
              <div className="flex flex-col gap-3 border-b border-ink-200 bg-ink-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-900">
                    {order?.customerName || order?.email || 'Unknown customer'}
                  </p>
                  {order?.customerName && order?.email && (
                    <p className="truncate text-xs text-ink-500">{order.email}</p>
                  )}
                  <p className="mt-1 text-xs text-ink-500">
                    {order?.createdAt ? moment(order.createdAt).format('LLL') : '—'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <PaymentStatusBadge status={order?.paymentDetails?.payment_status} />
                  <span className="text-lg font-bold text-ink-950">
                    {displayNPRCurrency(order?.totalAmount)}
                  </span>
                </div>
              </div>

              {/* --- Order body --- */}
              <div className="grid gap-6 p-5 lg:grid-cols-3">
                {/* Products */}
                <div className="lg:col-span-2">
                  <h3 className="mb-3 font-sans text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Items ({order?.productDetails?.length || 0})
                  </h3>

                  <ul className="space-y-3">
                    {(order?.productDetails || []).map((product, productIndex) => (
                      <li
                        key={`${product?.productId || 'item'}-${productIndex}`}
                        className="flex gap-3 rounded-xl border border-ink-200 p-3"
                      >
                        {/* image is an array on these records, and may be absent
                            on older ones — hence the optional chaining */}
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-ink-200 bg-white">
                          {product?.image?.[0] ? (
                            <img
                              src={product.image[0]}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full bg-ink-100" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink-900">
                            {product?.name || 'Unnamed item'}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-600">
                            <span className="font-semibold text-ink-900">
                              {displayNPRCurrency(product?.price)}
                            </span>
                            <span className="badge-neutral">Qty {product?.quantity ?? 1}</span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Payment + shipping */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-ink-200 p-4">
                    <h3 className="mb-3 flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-wide text-ink-500">
                      <FiCreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                      Payment
                    </h3>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-600">Method</dt>
                        <dd className="truncate font-medium capitalize text-ink-900">
                          {order?.paymentDetails?.payment_method_type?.[0] || '—'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-600">Status</dt>
                        <dd className="truncate font-medium text-ink-900">
                          {order?.paymentDetails?.payment_status || '—'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {order?.shipping_options?.length > 0 && (
                    <div className="rounded-xl border border-ink-200 p-4">
                      <h3 className="mb-3 flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-wide text-ink-500">
                        <FiTruck className="h-3.5 w-3.5" aria-hidden="true" />
                        Shipping
                      </h3>
                      <dl className="space-y-2 text-sm">
                        {order.shipping_options.map((shipping, shippingIndex) => (
                          <div
                            key={shipping?.shipping_rate || shippingIndex}
                            className="flex justify-between gap-2"
                          >
                            <dt className="text-ink-600">Rate</dt>
                            <dd className="font-medium text-ink-900">
                              {displayNPRCurrency(shipping?.shipping_amount)}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}

                  <div className="rounded-xl bg-clay-50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-clay-900">Total</span>
                      <span className="text-lg font-bold text-clay-900">
                        {displayNPRCurrency(order?.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default AllPaidOrder
