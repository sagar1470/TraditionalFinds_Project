import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'

import SummaryApi from '../common'
import locationOptions from '../helpers/location'
import displayNPRCurrency from '../helpers/displayCurrency'
import Modal from './ui/Modal'
import { fetchWithAuth } from '../helpers/authToken'

/**
 * Delivery details step, shown before payment.
 *
 * Two original bugs worth remembering:
 *
 * 1. On success it rendered <CartProduct /> *inside itself*, so the whole cart
 *    page appeared nested in the modal — and since CartProduct renders
 *    PlaceOrder, that could recurse. It now reports success upward and closes.
 * 2. It re-fetched the cart even though CartProduct already had the items; they
 *    are passed in as a prop instead.
 */
const PlaceOrder = ({
  onClose,
  onConfirmOrder,
  totalPrice,
  totalQty,
  cartItems = [],
  // Delivery details this customer used before, fetched by CartProduct
  initialDetails = null,
  // Existing unpaid order request to update rather than duplicate
  orderRequestId = '',
}) => {
  const user = useSelector((state) => state?.user?.user)
  const [submitting, setSubmitting] = useState(false)
  const [phoneError, setPhoneError] = useState('')

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone_no: '',
    address: '',
    city: '',
  })

  /* Prefill, so phone, region and city don't have to be retyped every time the
     form opens — including after a refresh wipes the cart page's "details
     confirmed" state.

     Name and email come from the account first, falling back to the last order.
     The address fields work the other way round: they're properties of a delivery,
     not of the account, so the last one used is the better guess.

     The account name previously sat behind initialDetails?.name, which meant a
     name typed on any earlier order kept winning over the signed-in user's own
     name — including a recipient's name entered when sending a gift.

     Empty fields are only filled in, never overwritten, so this cannot clobber
     something the customer is part-way through typing. */
  useEffect(() => {
    setForm((previous) => ({
      name: previous.name || user?.name || initialDetails?.name || '',
      email: previous.email || user?.email || initialDetails?.email || '',
      phone_no: previous.phone_no || initialDetails?.phone_no || '',
      address: previous.address || initialDetails?.address || '',
      city: previous.city || initialDetails?.city || '',
    }))
  }, [
    user?.name,
    user?.email,
    initialDetails?.name,
    initialDetails?.email,
    initialDetails?.phone_no,
    initialDetails?.address,
    initialDetails?.city,
  ])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const handlePhoneChange = (e) => {
    const { value } = e.target
    if (!/^\d{0,10}$/.test(value)) return
    setForm((previous) => ({ ...previous, phone_no: value }))
    setPhoneError('') // clear while typing; validated on submit
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!/^\d{10}$/.test(form.phone_no)) {
      setPhoneError('Enter a 10-digit phone number so we can reach you about delivery.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetchWithAuth(SummaryApi.OrderRequest.url, {
        method: SummaryApi.OrderRequest.method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: { ...form, totalPrice, totalQty },
          orderDetails: cartItems,
          /* Sending the existing id lets the backend correct that order in place
             when the basket is unchanged, rather than inserting a duplicate on
             every edit or refresh-and-retype. If the basket has changed it treats
             the submission as a new order instead. */
          orderRequestId: orderRequestId || undefined,
        }),
      })
      const result = await response.json()

      if (result?.success) {
        /* `created` distinguishes a brand-new order from a correction to one that
           already exists, so the message does not claim an order was placed when
           only the address changed. */
        toast.success(
          result?.created
            ? 'Order placed. You can see it under My orders — pay now to confirm it.'
            : 'Delivery details updated. You can pay now.'
        )
        // The id goes back up so the cart can attach it to the Stripe session and
        // reuse it on the next edit
        onConfirmOrder?.({ orderRequestId: result?.data?._id, details: form })
      } else {
        toast.error(result?.message || 'Could not save your order. Please try again.')
      }
    } catch (error) {
      toast.error('Network error. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const isIncomplete =
    !form.name.trim() || !form.email.trim() || !form.address || !form.city.trim()

  return (
    <Modal
      onClose={onClose}
      title="Delivery details"
      description="Step 1 of 2 — we'll take payment after this."
      size="lg"
      footer={
        <button
          type="submit"
          form="place-order-form"
          disabled={submitting || isIncomplete}
          className="btn-primary btn-lg w-full justify-center"
        >
          {submitting ? 'Saving…' : 'Save and continue to payment'}
        </button>
      }
    >
      <form id="place-order-form" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="order-name" className="label">
              Full name
            </label>
            <input
              id="order-name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              aria-describedby="order-name-hint"
              className="input"
              required
            />
            {/* Says where the value came from, and that it is still editable —
                otherwise a prefilled name looks like a field the customer cannot
                change when the parcel is going to somebody else. */}
            <p id="order-name-hint" className="mt-1.5 text-xs text-ink-500">
              From your account. Change it if the delivery is for someone else.
            </p>
          </div>

          <div>
            <label htmlFor="order-email" className="label">
              Email
            </label>
            <input
              id="order-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              className="input"
              required
            />
          </div>

          <div>
            <label htmlFor="order-phone" className="label">
              Phone number
            </label>
            <input
              id="order-phone"
              name="phone_no"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={10}
              value={form.phone_no}
              onChange={handlePhoneChange}
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? 'order-phone-error' : 'order-phone-hint'}
              className="input"
              required
            />
            {phoneError ? (
              <p id="order-phone-error" className="mt-1.5 text-xs text-red-700">
                {phoneError}
              </p>
            ) : (
              <p id="order-phone-hint" className="mt-1.5 text-xs text-ink-500">
                10 digits, no spaces
              </p>
            )}
          </div>

          <div>
            <label htmlFor="order-address" className="label">
              Delivery region
            </label>
            <select
              id="order-address"
              name="address"
              value={form.address}
              onChange={handleChange}
              className="input"
              required
            >
              <option value="">Select a region</option>
              {locationOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="order-city" className="label">
              City / town
            </label>
            <input
              id="order-city"
              name="city"
              type="text"
              autoComplete="address-level2"
              value={form.city}
              onChange={handleChange}
              className="input"
              required
            />
          </div>
        </div>

        {/* --- Order recap --- */}
        <div className="mt-6 rounded-xl bg-ink-50 p-4">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-600">Items</dt>
              <dd className="font-medium text-ink-900">{totalQty}</dd>
            </div>
            <div className="flex justify-between border-t border-ink-200 pt-2">
              <dt className="font-semibold text-ink-800">Total</dt>
              <dd className="font-bold text-ink-950">{displayNPRCurrency(totalPrice)}</dd>
            </div>
          </dl>
        </div>
      </form>
    </Modal>
  )
}

export default PlaceOrder
