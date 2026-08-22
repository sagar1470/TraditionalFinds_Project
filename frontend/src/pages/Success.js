import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiAlertTriangle, FiClock } from 'react-icons/fi';

import SUCCESSIMAGE from '../assest/success.gif';
import SummaryApi from '../common';
import Context from '../context';
import { fetchWithAuth } from '../helpers/authToken';

/* ============================================================================
 * Landing page for Stripe's success_url.
 *
 * This page used to be static. Arriving here only means Stripe redirected the
 * browser — it says nothing about whether the order was recorded. The one thing
 * that wrote to payment history was the webhook, and Stripe cannot deliver a
 * webhook to http://localhost:8000, so in development the order was never saved
 * while this page cheerfully claimed "Payment successful". That is why payment
 * history stayed empty.
 *
 * It now confirms the payment against our backend using the session id Stripe
 * appends to the redirect, and only claims success once the order actually
 * exists. Confirmation is idempotent and shared with the webhook, so whichever
 * arrives first wins and the other is a no-op.
 * ==========================================================================*/

const STATUS = {
  CONFIRMING: 'confirming',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  FAILED: 'failed',
};

const Success = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const { fetchUserAddToCart } = useContext(Context);

  /* No session id means this page was opened directly rather than reached through
     Stripe. There is nothing to confirm, so don't imply an order was placed. */
  const [status, setStatus] = useState(sessionId ? STATUS.CONFIRMING : STATUS.FAILED);
  const [message, setMessage] = useState('');

  // React 18 StrictMode mounts effects twice in development; confirmation is
  // idempotent server-side, but there is no reason to fire it twice
  const requestedRef = useRef(false);

  const confirmPayment = useCallback(async () => {
    try {
      const response = await fetchWithAuth(SummaryApi.ConfirmOrder.url, {
        method: SummaryApi.ConfirmOrder.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      const result = await response.json();

      if (result?.success) {
        setStatus(STATUS.CONFIRMED);
        // The cart is emptied as part of fulfilment, so refresh the header badge
        fetchUserAddToCart?.();
      } else if (response.status === 202) {
        // Real session, payment not settled yet. The webhook will finish the job.
        setStatus(STATUS.PROCESSING);
        setMessage(result?.message || '');
      } else {
        setStatus(STATUS.FAILED);
        setMessage(result?.message || '');
      }
    } catch (error) {
      setStatus(STATUS.FAILED);
      setMessage('We could not reach the server to confirm your payment.');
    }
  }, [sessionId, fetchUserAddToCart]);

  useEffect(() => {
    if (!sessionId || requestedRef.current) return;
    requestedRef.current = true;
    confirmPayment();
  }, [sessionId, confirmPayment]);

  /* --- Confirming --------------------------------------------------------- */
  if (status === STATUS.CONFIRMING) {
    return (
      <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
        <div className="card flex w-full max-w-md flex-col items-center p-8 text-center">
          <div className="skeleton mb-4 h-16 w-16 rounded-full" />
          <h1 className="text-xl font-bold text-ink-950">Confirming your payment…</h1>
          <p className="mt-2 text-sm text-ink-600">
            This only takes a moment. Please don't close this page.
          </p>
          <div className="mt-6 w-full space-y-2" aria-hidden="true">
            <div className="skeleton mx-auto h-3 w-3/4" />
            <div className="skeleton mx-auto h-3 w-1/2" />
          </div>
          <p className="sr-only" role="status">
            Confirming your payment
          </p>
        </div>
      </div>
    );
  }

  /* --- Paid, but not settled yet ------------------------------------------ */
  if (status === STATUS.PROCESSING) {
    return (
      <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
        <div className="card flex w-full max-w-md flex-col items-center p-8 text-center">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brass-100">
            <FiClock className="h-7 w-7 text-brass-700" aria-hidden="true" />
          </span>

          <h1 className="text-2xl font-bold text-ink-950">Payment processing</h1>
          <p className="mt-2 text-sm text-ink-600">
            {message || "Your payment hasn't cleared yet. We'll update your order as soon as it does."}
          </p>

          <div className="mt-7 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to="/myorder" className="btn-primary justify-center">
              View my orders
            </Link>
            <Link to="/product-category" className="btn-secondary justify-center">
              Keep browsing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* --- Could not confirm -------------------------------------------------- */
  if (status === STATUS.FAILED) {
    return (
      <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
        <div className="card flex w-full max-w-md flex-col items-center p-8 text-center">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
            <FiAlertTriangle className="h-7 w-7 text-red-700" aria-hidden="true" />
          </span>

          <h1 className="text-2xl font-bold text-ink-950">We couldn't confirm your payment</h1>
          <p className="mt-2 text-sm text-ink-600">
            {message ||
              (sessionId
                ? 'Your payment may still have gone through. Check your orders before paying again.'
                : 'This page needs to be reached from checkout. Nothing has been charged.')}
          </p>

          <div className="mt-7 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to="/myorder" className="btn-primary justify-center">
              Check my orders
            </Link>
            {sessionId && (
              <button
                type="button"
                onClick={() => {
                  setStatus(STATUS.CONFIRMING);
                  setMessage('');
                  confirmPayment();
                }}
                className="btn-secondary justify-center"
              >
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* --- Confirmed ---------------------------------------------------------- */
  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
      <div className="card flex w-full max-w-md animate-fadeIn flex-col items-center p-8 text-center">
        <img src={SUCCESSIMAGE} alt="" className="mb-4 h-32 w-32" />

        <h1 className="text-2xl font-bold text-ink-950">Payment successful</h1>
        <p className="mt-2 text-sm text-ink-600">
          Thank you — your order is confirmed. We'll email you the details and let you know
          as soon as it ships.
        </p>

        <div className="mt-7 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Link to="/paid-order" className="btn-primary justify-center">
            View my order
          </Link>
          <Link to="/product-category" className="btn-secondary justify-center">
            Keep browsing
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Success;
