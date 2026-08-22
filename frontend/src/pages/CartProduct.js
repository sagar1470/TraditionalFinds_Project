import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadStripe } from '@stripe/stripe-js'
import { toast } from 'react-toastify'
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiLock,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiTrash2,
} from 'react-icons/fi'

import SummaryApi from '../common'
import Context from '../context'
import displayNPRCurrency from '../helpers/displayCurrency'
import productCategory from '../helpers/productCategory'
import EmptyState from '../components/ui/EmptyState'
import Modal from '../components/ui/Modal'
import PlaceOrder from '../components/PlaceOrder'
import { fetchWithAuth } from '../helpers/authToken'

/* Mirrors MIN_PER_ITEM / MAX_PER_ITEM in backend/helper/cartLimits.js. The server
   clamps too — this copy only exists so the buttons can disable at the bounds
   instead of letting the customer click into a rejected request. */
const MIN_PER_ITEM = 1
const MAX_PER_ITEM = 5

/* Quantity changes are written after a pause rather than on every click. Tapping
   "+" four times used to fire four requests and four full cart refetches, with the
   row greyed out between each one. */
const QUANTITY_SYNC_DELAY = 500

const categoryLabel = (value) =>
  productCategory.find((category) => category.value === value)?.label || value

/* `populate("productId")` yields null when the product document has been deleted,
   so a cart row can outlive the thing it points at. Those rows must not count
   towards totals or be sent to Stripe. */
const isAvailable = (item) => Boolean(item?.productId?._id)

const clampQuantity = (value) =>
  Math.min(MAX_PER_ITEM, Math.max(MIN_PER_ITEM, Number(value) || MIN_PER_ITEM))

const lineSavings = (item) => {
  const product = item?.productId
  const mrp = Number(product?.price) || 0
  const selling = Number(product?.sellingPrice) || 0
  const quantity = Number(item?.quantity) || 0

  return mrp > selling ? (mrp - selling) * quantity : 0
}

const CartProduct = () => {
  const context = useContext(Context)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [syncingIds, setSyncingIds] = useState(() => new Set())
  const [removingIds, setRemovingIds] = useState(() => new Set())
  const [clearing, setClearing] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [payingNow, setPayingNow] = useState(false)

  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [detailsConfirmed, setDetailsConfirmed] = useState(false)
  const [confirmedSnapshot, setConfirmedSnapshot] = useState({ qty: 0, price: 0 })

  /* The delivery step used to live purely in React state, so a refresh wiped it
     and the form had to be filled in again even when nothing about the order had
     changed. These hold the server-side request so it survives a reload. */
  const [orderRequestId, setOrderRequestId] = useState('')
  const [savedDetails, setSavedDetails] = useState(null)
  const [pendingTotals, setPendingTotals] = useState(null)
  const [restoringDetails, setRestoringDetails] = useState(true)

  const restoredRef = useRef(false)
  const selectAllRef = useRef(null)

  /* Quantity sync bookkeeping.
     syncTimers   — pending debounce timer per row
     pendingQty   — the value that timer intends to write, so it can be flushed
     rollbackQty  — the last value the server confirmed, for reverting a failure */
  const syncTimers = useRef({})
  const pendingQty = useRef({})
  const rollbackQty = useRef({})

  // Ids seen on the previous fetch, used to tell a brand-new row apart from one
  // the customer has deliberately deselected
  const knownIds = useRef(new Set())

  /* --- Data --------------------------------------------------------------- */
  const fetchCart = useCallback(async () => {
    try {
      const response = await fetchWithAuth(SummaryApi.DisplayingAddedCartProduct.url, {
        method: SummaryApi.DisplayingAddedCartProduct.method,
        headers: { 'content-type': 'application/json' },
      })
      const result = await response.json()
      const nextItems = Array.isArray(result?.data) ? result.data : []

      setItems(nextItems)

      /* Selection survives a refetch. Anything newly arrived is selected (on the
         first load that means everything), anything already known keeps its state,
         and unavailable rows are never selectable. */
      setSelectedIds((previous) => {
        const next = new Set()

        nextItems.filter(isAvailable).forEach((item) => {
          const isNew = !knownIds.current.has(item._id)
          if (isNew || previous.has(item._id)) next.add(item._id)
        })

        return next
      })

      knownIds.current = new Set(nextItems.map((item) => item._id))
    } catch (error) {
      setItems([])
    } finally {
      // The old page declared `loading` but never set it, so its skeletons
      // were unreachable and an empty cart flashed "No Data" while loading.
      setLoading(false)
    }
  }, [])

  const fetchPendingRequest = useCallback(async () => {
    try {
      const response = await fetchWithAuth(SummaryApi.PendingOrderRequest.url, {
        method: SummaryApi.PendingOrderRequest.method,
        headers: { 'content-type': 'application/json' },
      })
      const result = await response.json()

      if (result?.success) {
        const pending = result?.data?.pending || null

        setOrderRequestId(pending?._id || '')
        setPendingTotals(
          pending
            ? { qty: Number(pending.orderQty) || 0, price: Number(pending.TotalPrice) || 0 }
            : null
        )
        setSavedDetails(pending?.details || result?.data?.lastUsed || null)
      }
    } catch (error) {
      // Not fatal — the customer just fills the form in as before
    } finally {
      setRestoringDetails(false)
    }
  }, [])

  useEffect(() => {
    fetchCart()
    fetchPendingRequest()
  }, [fetchCart, fetchPendingRequest])

  /* Leaving the page inside the debounce window would otherwise discard the last
     quantity change. `keepalive` lets the request outlive the unmount. */
  useEffect(
    () => () => {
      Object.entries(syncTimers.current).forEach(([id, timer]) => {
        window.clearTimeout(timer)

        const quantity = pendingQty.current[id]
        if (quantity === undefined) return

        fetchWithAuth(SummaryApi.UpdateCartProduct.url, {
          method: SummaryApi.UpdateCartProduct.method,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ _id: id, quantity }),
          keepalive: true,
        }).catch(() => {})
      })
    },
    []
  )

  /* --- Derived ------------------------------------------------------------ */
  const availableItems = useMemo(() => items.filter(isAvailable), [items])
  const unavailableItems = useMemo(() => items.filter((item) => !isAvailable(item)), [items])

  const selectedItems = useMemo(
    () => availableItems.filter((item) => selectedIds.has(item._id)),
    [availableItems, selectedIds]
  )

  // Totals follow the selection, not the whole basket, because that is what will
  // actually be charged
  const { totalQty, subtotal, savings } = useMemo(
    () =>
      selectedItems.reduce(
        (accumulator, item) => {
          const quantity = Number(item?.quantity) || 0
          const unitPrice = Number(item?.productId?.sellingPrice) || 0

          return {
            totalQty: accumulator.totalQty + quantity,
            subtotal: accumulator.subtotal + quantity * unitPrice,
            savings: accumulator.savings + lineSavings(item),
          }
        },
        { totalQty: 0, subtotal: 0, savings: 0 }
      ),
    [selectedItems]
  )

  const allSelected = availableItems.length > 0 && selectedIds.size === availableItems.length
  const partiallySelected = selectedIds.size > 0 && !allSelected

  // `indeterminate` is not expressible as JSX, only as a DOM property
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = partiallySelected
  }, [partiallySelected])

  /* Restore the confirmed delivery step after a refresh — only while the saved
     request still describes what is selected now. If the basket or the selection
     changed, re-confirmation is correct, because the stored totals no longer match
     what is being bought. */
  useEffect(() => {
    if (restoredRef.current) return
    if (loading || restoringDetails) return

    restoredRef.current = true

    if (!pendingTotals || selectedItems.length === 0) return

    if (pendingTotals.qty === totalQty && pendingTotals.price === subtotal) {
      setConfirmedSnapshot({ qty: totalQty, price: subtotal })
      setDetailsConfirmed(true)
    }
  }, [loading, restoringDetails, pendingTotals, selectedItems.length, totalQty, subtotal])

  // Changing the cart or the selection after confirming means reconfirming
  useEffect(() => {
    if (
      detailsConfirmed &&
      (totalQty !== confirmedSnapshot.qty || subtotal !== confirmedSnapshot.price)
    ) {
      setDetailsConfirmed(false)
    }
  }, [totalQty, subtotal, detailsConfirmed, confirmedSnapshot])

  /* --- Quantity ----------------------------------------------------------- */
  const markSyncing = (id, active) =>
    setSyncingIds((previous) => {
      const next = new Set(previous)
      if (active) next.add(id)
      else next.delete(id)
      return next
    })

  const revertQuantity = useCallback((id) => {
    const previous = rollbackQty.current[id]
    if (previous === undefined) return

    setItems((current) =>
      current.map((item) => (item._id === id ? { ...item, quantity: previous } : item))
    )
    delete rollbackQty.current[id]
  }, [])

  const pushQuantity = useCallback(
    async (id, quantity) => {
      markSyncing(id, true)

      try {
        const response = await fetchWithAuth(SummaryApi.UpdateCartProduct.url, {
          method: SummaryApi.UpdateCartProduct.method,
          credentials: 'include',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ _id: id, quantity }),
        })
        const result = await response.json()

        if (result?.success) {
          delete rollbackQty.current[id]
          delete pendingQty.current[id]

          /* The server clamps independently. If it settled on a different value,
             take its answer rather than leaving the screen out of step with it. */
          const serverQuantity = Number(result?.data?.quantity)
          if (Number.isFinite(serverQuantity) && serverQuantity !== quantity) {
            setItems((current) =>
              current.map((item) =>
                item._id === id ? { ...item, quantity: serverQuantity } : item
              )
            )
          }
        } else {
          revertQuantity(id)
          toast.error(result?.message || 'Could not update the quantity')
        }
      } catch (error) {
        revertQuantity(id)
        toast.error('Network error. Your cart has been put back.')
      } finally {
        markSyncing(id, false)
      }
    },
    [revertQuantity]
  )

  /* Applied to the screen immediately, written to the server after a pause. The
     previous implementation awaited the request and then refetched the entire cart
     on every single click. */
  const changeQuantity = (item, nextQuantity) => {
    const id = item?._id
    const desired = clampQuantity(nextQuantity)

    if (!id || desired === (Number(item?.quantity) || 0)) return

    // Captured once per burst of clicks, so a revert goes back to the last value
    // the server actually confirmed rather than to the previous click
    if (rollbackQty.current[id] === undefined) {
      rollbackQty.current[id] = Number(item?.quantity) || MIN_PER_ITEM
    }

    setItems((current) =>
      current.map((entry) => (entry._id === id ? { ...entry, quantity: desired } : entry))
    )

    pendingQty.current[id] = desired
    window.clearTimeout(syncTimers.current[id])
    syncTimers.current[id] = window.setTimeout(() => {
      delete syncTimers.current[id]
      pushQuantity(id, desired)
    }, QUANTITY_SYNC_DELAY)
  }

  /* --- Remove, undo, clear ------------------------------------------------- */
  const restoreItem = useCallback(
    async (snapshot) => {
      try {
        const response = await fetchWithAuth(SummaryApi.addToCartProduct.url, {
          method: SummaryApi.addToCartProduct.method,
          credentials: 'include',
          headers: { 'content-type': 'application/json' },
          // The backend accepts a quantity so the item comes back exactly as it was,
          // not reset to 1
          body: JSON.stringify({
            productId: snapshot?.productId?._id,
            quantity: snapshot?.quantity,
          }),
        })
        const result = await response.json()

        if (result?.success) {
          await fetchCart()
          await context?.fetchUserAddToCart?.()
        } else {
          toast.error(result?.message || 'Could not put that item back')
        }
      } catch (error) {
        toast.error('Network error. Could not put that item back.')
      }
    },
    [fetchCart, context]
  )

  const removeItem = async (item) => {
    const id = item?._id
    const name = item?.productId?.productName || 'Item'
    const index = items.findIndex((entry) => entry._id === id)

    // A row that is going away must not have a queued quantity write land after it
    window.clearTimeout(syncTimers.current[id])
    delete syncTimers.current[id]
    delete pendingQty.current[id]
    delete rollbackQty.current[id]

    setRemovingIds((previous) => new Set(previous).add(id))

    // Optimistic: the row leaves at once instead of after a round trip
    setItems((current) => current.filter((entry) => entry._id !== id))
    setSelectedIds((previous) => {
      const next = new Set(previous)
      next.delete(id)
      return next
    })

    const putItBack = () => {
      setItems((current) => {
        const next = [...current]
        next.splice(index < 0 ? next.length : index, 0, item)
        return next
      })
      if (isAvailable(item)) {
        setSelectedIds((previous) => new Set(previous).add(id))
      }
    }

    try {
      const response = await fetchWithAuth(SummaryApi.DeleteCartProduct.url, {
        method: SummaryApi.DeleteCartProduct.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ _id: id }),
      })
      const result = await response.json()

      if (result?.success) {
        await context?.fetchUserAddToCart?.()

        // Undo matters most here: removal is one click with no confirmation step
        if (isAvailable(item)) {
          toast.success(
            ({ closeToast }) => (
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">{name} removed</span>
                <button
                  type="button"
                  onClick={() => {
                    closeToast?.()
                    restoreItem(item)
                  }}
                  className="shrink-0 font-semibold underline underline-offset-2"
                >
                  Undo
                </button>
              </div>
            ),
            { autoClose: 6000 }
          )
        } else {
          toast.success('Unavailable item removed')
        }
      } else {
        putItBack()
        toast.error(result?.message || 'Could not remove the item')
      }
    } catch (error) {
      putItBack()
      toast.error('Network error. Please try again.')
    } finally {
      setRemovingIds((previous) => {
        const next = new Set(previous)
        next.delete(id)
        return next
      })
    }
  }

  const clearCart = async () => {
    setClearing(true)
    try {
      const response = await fetchWithAuth(SummaryApi.ClearCart.url, {
        method: SummaryApi.ClearCart.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
      })
      const result = await response.json()

      if (result?.success) {
        setItems([])
        setSelectedIds(new Set())
        knownIds.current = new Set()
        setDetailsConfirmed(false)
        await context?.fetchUserAddToCart?.()
        toast.success(result?.message || 'Cart cleared')
      } else {
        toast.error(result?.message || 'Could not clear your cart')
      }
    } catch (error) {
      toast.error('Network error. Please try again.')
    } finally {
      setClearing(false)
      setShowClearConfirm(false)
    }
  }

  /* --- Selection ---------------------------------------------------------- */
  const toggleItem = (id) =>
    setSelectedIds((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleAll = () =>
    setSelectedIds(allSelected ? new Set() : new Set(availableItems.map((item) => item._id)))

  /* --- Checkout ----------------------------------------------------------- */
  const handlePayment = async () => {
    const publishableKey = process.env.REACT_APP_STRIPE_PUBLIC_KEY

    if (!publishableKey) {
      toast.error('Payments are not configured. Please contact support.')
      return
    }

    if (selectedItems.length === 0) {
      toast.error('Select at least one item to pay for.')
      return
    }

    setPayingNow(true)
    try {
      const stripe = await loadStripe(publishableKey)
      const response = await fetchWithAuth(SummaryApi.payment.url, {
        method: SummaryApi.payment.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        /* Only the selected rows are charged, and orderRequestId travels into the
           Stripe session metadata so fulfilment can mark these delivery details
           paid rather than leaving them in the admin order-request queue. */
        body: JSON.stringify({ cartItems: selectedItems, orderRequestId }),
      })
      const result = await response.json()

      if (result?.id) {
        await stripe.redirectToCheckout({ sessionId: result.id })
      } else {
        // Previously this failed silently and the button just did nothing
        toast.error(result?.message || 'Could not start checkout. Please try again.')
      }
    } catch (error) {
      toast.error('Could not reach the payment provider. Please try again.')
    } finally {
      setPayingNow(false)
    }
  }

  const confirmDetails = ({ orderRequestId: savedId, details } = {}) => {
    if (savedId) setOrderRequestId(savedId)
    if (details) setSavedDetails(details)

    setConfirmedSnapshot({ qty: totalQty, price: subtotal })
    setDetailsConfirmed(true)
    setShowDetailsModal(false)
  }

  const openDetails = () => {
    if (selectedItems.length === 0) {
      toast.error('Select at least one item to continue.')
      return
    }
    setShowDetailsModal(true)
  }

  /* --- Render ------------------------------------------------------------- */
  /* Waiting on the saved delivery details too, so the checkout button does not
     flash "Continue to delivery details" and then swap to "Pay securely" a moment
     later on a page where that step was already completed. */
  if (loading || restoringDetails) {
    return (
      <div className="container-page py-8 md:py-10">
        <div className="skeleton mb-8 h-8 w-48" />
        <div className="grid gap-8 lg:grid-cols-[1fr,22rem]">
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card h-32 p-3">
                <div className="flex h-full gap-4">
                  <div className="skeleton h-full w-24 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2.5">
                    <div className="skeleton h-4 w-3/5" />
                    <div className="skeleton h-3 w-1/3" />
                    <div className="skeleton h-8 w-32 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="skeleton h-64 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="container-page py-10 md:py-16">
        <h1 className="mb-8 text-2xl font-bold tracking-tight text-ink-950 md:text-3xl">
          Your cart
        </h1>
        <EmptyState
          icon={FiShoppingBag}
          title="Your cart is empty"
          description="Once you add a piece it will appear here, along with delivery and payment options."
          actionLabel="Start browsing"
          actionTo="/product-category"
        />
      </div>
    )
  }

  const checkoutDisabled = selectedItems.length === 0

  /* Shared by the sidebar and the mobile bar so the two can never disagree about
     which step the customer is on. */
  const checkoutAction = detailsConfirmed ? (
    <button
      type="button"
      onClick={handlePayment}
      disabled={payingNow || checkoutDisabled}
      className="btn-primary btn-lg w-full justify-center"
    >
      <FiLock className="h-4 w-4" aria-hidden="true" />
      {payingNow ? 'Redirecting…' : `Pay ${displayNPRCurrency(subtotal)} securely`}
    </button>
  ) : (
    <button
      type="button"
      onClick={openDetails}
      disabled={checkoutDisabled}
      className="btn-primary btn-lg w-full justify-center"
    >
      Continue to delivery details
    </button>
  )

  return (
    /* Bottom padding clears the fixed mobile checkout bar */
    <div className="container-page py-8 pb-32 md:py-10 lg:pb-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950 md:text-3xl">Your cart</h1>
          <p className="mt-1 text-sm text-ink-600">
            {availableItems.length} {availableItems.length === 1 ? 'item' : 'items'}
            {selectedItems.length !== availableItems.length && (
              <span className="text-ink-500"> · {selectedItems.length} selected</span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Link to="/product-category" className="btn-ghost btn-sm">
            <FiArrowLeft className="h-4 w-4" aria-hidden="true" />
            Continue shopping
          </Link>
          <button
            type="button"
            onClick={() => setShowClearConfirm(true)}
            className="btn-ghost btn-sm text-red-700 hover:bg-red-50"
          >
            <FiTrash2 className="h-4 w-4" aria-hidden="true" />
            Clear cart
          </button>
        </div>
      </div>

      {unavailableItems.length > 0 && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-brass-200 bg-brass-50 px-4 py-3">
          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brass-700" aria-hidden="true" />
          <p className="text-sm text-brass-900">
            {unavailableItems.length === 1
              ? 'One item in your cart is no longer available'
              : `${unavailableItems.length} items in your cart are no longer available`}{' '}
            and cannot be bought. They are excluded from your total.
          </p>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr,22rem]">
        {/* ================= Items ================= */}
        <div>
          {availableItems.length > 0 && (
            <div className="mb-3 flex items-center gap-3 border-b border-ink-200 pb-3">
              <input
                ref={selectAllRef}
                id="select-all-items"
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="h-4 w-4 shrink-0 cursor-pointer rounded border-ink-300 text-clay-700 focus:ring-2 focus:ring-clay-600/30"
              />
              <label
                htmlFor="select-all-items"
                className="cursor-pointer text-sm font-medium text-ink-700"
              >
                {allSelected ? 'Deselect all' : 'Select all'}
              </label>
            </div>
          )}

          <ul className="space-y-4">
            {items.map((item) => {
              const product = item?.productId
              const available = isAvailable(item)
              const quantity = Number(item?.quantity) || 0
              const unitPrice = Number(product?.sellingPrice) || 0
              const mrp = Number(product?.price) || 0
              const isRemoving = removingIds.has(item?._id)
              const isSyncing = syncingIds.has(item?._id)
              const selected = selectedIds.has(item?._id)

              /* An unavailable row still needs to be visible and removable —
                 silently hiding it would leave the customer wondering where the
                 item went, and the row would linger in the database. */
              if (!available) {
                return (
                  <li
                    key={item?._id}
                    className={`card border-dashed p-3 sm:p-4 ${isRemoving ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-ink-200 bg-ink-100 text-ink-400">
                        <FiShoppingBag className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink-800">
                          This product is no longer available
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          It was removed from the shop after you added it.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item)}
                        disabled={isRemoving}
                        className="btn-secondary btn-sm shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                )
              }

              return (
                <li
                  key={item?._id}
                  className={`card p-3 transition-opacity sm:p-4 ${isRemoving ? 'opacity-50' : ''} ${
                    selected ? '' : 'border-dashed'
                  }`}
                >
                  <div className="flex gap-3 sm:gap-4">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleItem(item._id)}
                      aria-label={`Include ${product?.productName} in this order`}
                      className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-ink-300 text-clay-700 focus:ring-2 focus:ring-clay-600/30"
                    />

                    <Link
                      to={`/product/${product?._id}`}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-ink-200 bg-white sm:h-28 sm:w-28"
                    >
                      <img
                        src={product?.productImage?.[0]}
                        alt={product?.productName || ''}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="font-sans text-sm font-semibold leading-snug text-ink-900 sm:text-base">
                            <Link
                              to={`/product/${product?._id}`}
                              className="line-clamp-2 transition-colors hover:text-clay-700"
                            >
                              {product?.productName}
                            </Link>
                          </h2>
                          <p className="mt-0.5 truncate text-xs text-ink-500">
                            {categoryLabel(product?.category)}
                          </p>

                          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <p className="text-sm text-ink-600">
                              {displayNPRCurrency(unitPrice)} each
                            </p>
                            {/* Only worth showing when there is a genuine reduction */}
                            {mrp > unitPrice && (
                              <>
                                <p className="text-xs text-ink-400 line-through">
                                  {displayNPRCurrency(mrp)}
                                </p>
                                <p className="text-xs font-semibold text-emerald-700">
                                  {Math.round(((mrp - unitPrice) / mrp) * 100)}% off
                                </p>
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item)}
                          disabled={isRemoving}
                          aria-label={`Remove ${product?.productName} from cart`}
                          className="shrink-0 rounded-full p-2 text-ink-400 transition-colors hover:bg-red-50 hover:text-red-700"
                        >
                          <FiTrash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        {/* Buttons disable at the bounds rather than silently
                            ignoring the click, as the old handlers did. */}
                        <div className="flex items-center gap-1 rounded-full border border-ink-300 p-1">
                          <button
                            type="button"
                            onClick={() => changeQuantity(item, quantity - 1)}
                            disabled={isRemoving || quantity <= MIN_PER_ITEM}
                            aria-label={`Decrease quantity of ${product?.productName}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-40"
                          >
                            <FiMinus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          <span
                            className="w-8 text-center text-sm font-semibold text-ink-900"
                            aria-live="polite"
                          >
                            {quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() => changeQuantity(item, quantity + 1)}
                            disabled={isRemoving || quantity >= MAX_PER_ITEM}
                            aria-label={`Increase quantity of ${product?.productName}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-40"
                          >
                            <FiPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-base font-bold text-ink-950">
                            {displayNPRCurrency(unitPrice * quantity)}
                          </p>
                          {/* Quiet, inline, and only while a write is in flight —
                              the row is no longer greyed out for every click */}
                          {isSyncing && <p className="text-[11px] text-ink-400">Saving…</p>}
                        </div>
                      </div>

                      {quantity >= MAX_PER_ITEM && (
                        <p className="text-xs text-ink-500">
                          Maximum {MAX_PER_ITEM} per item — these are handmade in small batches.
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        {/* ================= Summary ================= */}
        <aside className="hidden lg:block">
          <div className="card sticky top-[calc(var(--header-h)+1.5rem)] overflow-hidden">
            <h2 className="border-b border-ink-200 px-5 py-4 text-base font-semibold text-ink-950">
              Order summary
            </h2>

            <div className="px-5 py-4">
              <dl className="space-y-3 text-sm" aria-live="polite">
                <div className="flex justify-between">
                  <dt className="text-ink-600">Items</dt>
                  <dd className="font-medium text-ink-900">{totalQty}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-600">Subtotal</dt>
                  <dd className="font-medium text-ink-900">{displayNPRCurrency(subtotal)}</dd>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-emerald-700">You save</dt>
                    <dd className="font-medium text-emerald-700">
                      −{displayNPRCurrency(savings)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-ink-600">Delivery</dt>
                  <dd className="text-ink-500">Calculated at checkout</dd>
                </div>
                <div className="flex justify-between border-t border-ink-200 pt-3 text-base">
                  <dt className="font-semibold text-ink-900">Total</dt>
                  <dd className="font-bold text-ink-950">{displayNPRCurrency(subtotal)}</dd>
                </div>
              </dl>

              <div className="mt-5">
                {checkoutDisabled ? (
                  <p className="rounded-xl bg-ink-50 px-4 py-3 text-center text-xs text-ink-600">
                    Select an item to continue
                  </p>
                ) : (
                  <>
                    {checkoutAction}
                    {detailsConfirmed && (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowDetailsModal(true)}
                          className="btn-ghost btn-sm mt-2 w-full"
                        >
                          Edit delivery details
                        </button>
                        {/* Confirming details creates the order, so say where it
                            went. Otherwise the only feedback is a toast that
                            disappears, and the order looks lost until payment. */}
                        <p className="mt-2 text-center text-xs text-ink-500">
                          Saved in{' '}
                          <Link
                            to="/myorder"
                            className="font-semibold text-clay-700 underline underline-offset-2 hover:text-clay-800"
                          >
                            My orders
                          </Link>{' '}
                          as awaiting payment
                        </p>
                      </>
                    )}
                  </>
                )}
              </div>

              <p className="mt-4 flex items-start gap-2 text-xs text-ink-500">
                <FiLock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Card details are handled by Stripe. We never see or store them.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* ================= Mobile checkout bar =================
          The sidebar sits below a long item list on a phone, so the total and the
          primary action stay reachable at the bottom of the viewport instead. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white/95 px-4 py-3 shadow-[0_-2px_12px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden">
        <div className="container-page flex items-center gap-4 px-0">
          <div className="min-w-0 shrink-0">
            <p className="text-xs text-ink-500">
              Total · {totalQty} {totalQty === 1 ? 'item' : 'items'}
            </p>
            <p className="text-lg font-bold leading-tight text-ink-950">
              {displayNPRCurrency(subtotal)}
            </p>
          </div>
          <div className="min-w-0 flex-1">
            {checkoutDisabled ? (
              <p className="text-center text-xs text-ink-600">Select an item to continue</p>
            ) : (
              checkoutAction
            )}
          </div>
        </div>
      </div>

      {showClearConfirm && (
        <Modal
          onClose={() => setShowClearConfirm(false)}
          title="Clear your cart?"
          description={`This removes all ${items.length} ${
            items.length === 1 ? 'item' : 'items'
          }. This cannot be undone.`}
          size="sm"
          footer={
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="btn-secondary"
              >
                Keep my cart
              </button>
              <button
                type="button"
                onClick={clearCart}
                disabled={clearing}
                className="btn-primary bg-red-700 hover:bg-red-800"
              >
                {clearing ? 'Clearing…' : 'Clear cart'}
              </button>
            </div>
          }
        >
          <p className="text-sm text-ink-600">
            Removing a single item instead gives you an undo option.
          </p>
        </Modal>
      )}

      {showDetailsModal && (
        <PlaceOrder
          onClose={() => setShowDetailsModal(false)}
          onConfirmOrder={confirmDetails}
          totalPrice={subtotal}
          totalQty={totalQty}
          cartItems={selectedItems}
          initialDetails={savedDetails}
          orderRequestId={orderRequestId}
        />
      )}
    </div>
  )
}

export default CartProduct
