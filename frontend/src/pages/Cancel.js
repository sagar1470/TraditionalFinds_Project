import React from 'react'
import { Link } from 'react-router-dom'
import CANCELIMAGE from '../assest/cancel.gif'

const Cancel = () => {
  return (
    <div className="container-page py-16">
      <div className="card mx-auto flex w-full max-w-md animate-fadeIn flex-col items-center p-8 text-center">
        <img
          src={CANCELIMAGE}
          width={140}
          height={140}
          className="mix-blend-multiply"
          alt=""
        />

        <h1 className="mt-4 text-xl font-bold text-ink-950">Payment cancelled</h1>
        <p className="mt-2 text-sm text-ink-600">
          Nothing has been charged. Your cart is still saved, so you can pick up where you
          left off whenever you're ready.
        </p>

        <div className="mt-7 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          {/* This used to link to /cart, which isn't a route — it 404'd */}
          <Link to="/cart-product" className="btn-primary justify-center">
            Back to cart
          </Link>
          <Link to="/product-category" className="btn-secondary justify-center">
            Keep browsing
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Cancel
