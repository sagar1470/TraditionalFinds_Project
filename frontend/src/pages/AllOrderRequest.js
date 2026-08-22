import React, { useCallback, useEffect, useMemo, useState } from 'react'
import moment from 'moment'
import { toast } from 'react-toastify'
import { FiClipboard, FiMail, FiMapPin, FiPhone, FiSearch, FiUser } from 'react-icons/fi'

import SummaryApi from '../common'
import displayNPRCurrency from '../helpers/displayCurrency'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import { fetchWithAuth } from '../helpers/authToken'

const AllOrderRequest = () => {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetchWithAuth(SummaryApi.AllUserOrderRequest.url, {
        method: SummaryApi.AllUserOrderRequest.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
      })
      const result = await response.json()

      if (result?.success) {
        setRequests(Array.isArray(result.data) ? result.data : [])
      } else {
        toast.error(result?.message || 'Could not load order requests')
        setRequests([])
      }
    } catch (error) {
      toast.error('Network error while loading order requests')
      setRequests([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return requests
    return requests.filter(
      (request) =>
        request?.BuyerName?.toLowerCase().includes(term) ||
        request?.BuyerEmail?.toLowerCase().includes(term) ||
        String(request?.phone_no || '').includes(term)
    )
  }, [requests, query])

  return (
    <div>
      <PageHeader
        title="Order requests"
        description="Delivery details customers submitted before paying. Use these to arrange dispatch."
        meta={loading ? undefined : `${requests.length} request${requests.length === 1 ? '' : 's'}`}
        actions={
          requests.length > 0 && (
            <div className="relative">
              <label htmlFor="request-search" className="sr-only">
                Search order requests
              </label>
              <FiSearch
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden="true"
              />
              <input
                id="request-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email or phone"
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
              <div className="skeleton h-4 w-64" />
              <div className="mt-4 grid gap-4 lg:grid-cols-3">
                <div className="skeleton h-32 rounded-xl" />
                <div className="skeleton h-32 rounded-xl lg:col-span-2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && requests.length === 0 && (
        <EmptyState
          icon={FiClipboard}
          title="No order requests"
          description="When a customer submits their delivery details at checkout, the request will appear here."
        />
      )}

      {!loading && requests.length > 0 && filtered.length === 0 && (
        <EmptyState
          icon={FiSearch}
          title={`Nothing matches “${query}”`}
          description="Try a different name, email address or phone number."
          actionLabel="Clear search"
          onAction={() => setQuery('')}
        />
      )}

      {!loading && filtered.length > 0 && (
        <ul className="space-y-5">
          {filtered.map((request) => (
            <li key={request._id} className="card overflow-hidden">
              {/* --- Header --- */}
              <div className="grid gap-4 border-b border-ink-200 bg-ink-50 px-5 py-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
                    Customer
                  </p>
                  <p className="mt-1 truncate font-semibold text-ink-900">
                    {request?.BuyerName || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
                    Requested
                  </p>
                  <p className="mt-1 text-sm text-ink-800">
                    {request?.createdAt ? moment(request.createdAt).format('LLL') : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
                    Items
                  </p>
                  <p className="mt-1 text-sm text-ink-800">{request?.orderQty ?? 0}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
                    Total
                  </p>
                  <p className="mt-1 text-lg font-bold text-ink-950">
                    {displayNPRCurrency(request?.TotalPrice)}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 p-5 lg:grid-cols-3">
                {/* --- Contact --- */}
                <div className="rounded-xl border border-ink-200 p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-wide text-ink-500">
                    <FiUser className="h-3.5 w-3.5" aria-hidden="true" />
                    Contact &amp; delivery
                  </h3>

                  <dl className="space-y-3 text-sm">
                    <div>
                      <dt className="flex items-center gap-1.5 text-xs text-ink-500">
                        <FiMail className="h-3 w-3" aria-hidden="true" />
                        Email
                      </dt>
                      <dd className="mt-0.5 break-words font-medium text-ink-900">
                        <a
                          href={`mailto:${request?.BuyerEmail}`}
                          className="transition-colors hover:text-clay-700"
                        >
                          {request?.BuyerEmail || '—'}
                        </a>
                      </dd>
                    </div>

                    <div>
                      <dt className="flex items-center gap-1.5 text-xs text-ink-500">
                        <FiPhone className="h-3 w-3" aria-hidden="true" />
                        Phone
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink-900">
                        {request?.phone_no ? (
                          <a
                            href={`tel:${request.phone_no}`}
                            className="transition-colors hover:text-clay-700"
                          >
                            {request.phone_no}
                          </a>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>

                    <div>
                      <dt className="flex items-center gap-1.5 text-xs text-ink-500">
                        <FiMapPin className="h-3 w-3" aria-hidden="true" />
                        Address
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink-900">
                        {request?.address || '—'}
                        {/* BuyerCity is on the model but the old page never showed it */}
                        {request?.BuyerCity && (
                          <span className="block text-ink-600">{request.BuyerCity}</span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* --- Items --- */}
                <div className="lg:col-span-2">
                  <h3 className="mb-3 font-sans text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Requested items
                  </h3>

                  <ul className="space-y-3">
                    {(request?.orderDetails || []).map((line, lineIndex) => {
                      // orderDetails entries carry a populated productId, but
                      // it can be null if the product was deleted since.
                      const product = line?.productId
                      const quantity = Number(line?.quantity) || 0
                      const unitPrice = Number(product?.sellingPrice) || 0

                      return (
                        <li
                          key={line?._id || lineIndex}
                          className="flex gap-3 rounded-xl border border-ink-200 p-3"
                        >
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-ink-200 bg-white">
                            {product?.productImage?.[0] ? (
                              <img
                                src={product.productImage[0]}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="h-full w-full bg-ink-100" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            {product ? (
                              <>
                                <p className="truncate text-sm font-semibold text-ink-900">
                                  {product.productName}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-ink-500">
                                  {product.sellerName}
                                  {product.shopName ? ` · ${product.shopName}` : ''}
                                </p>
                              </>
                            ) : (
                              <p className="text-sm font-medium italic text-ink-500">
                                Product no longer available
                              </p>
                            )}

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <span className="badge-neutral">Qty {quantity}</span>
                              <span className="text-sm font-semibold text-ink-900">
                                {displayNPRCurrency(unitPrice * quantity)}
                              </span>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default AllOrderRequest
