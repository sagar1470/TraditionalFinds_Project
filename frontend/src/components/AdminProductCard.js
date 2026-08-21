import React, { useState } from 'react'
import { FiEdit2, FiImage } from 'react-icons/fi'

import AdminEditProduct from './AdminEditProduct.js'
import displayNPRCurrency from '../helpers/displayCurrency.js'
import productCategory from '../helpers/productCategory.js'

const categoryLabel = (value) =>
  productCategory.find((category) => category.value === value)?.label || value

const AdminProductCard = ({ data, fetchdata }) => {
  const [editProduct, setEditProduct] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)

  const price = Number(data?.price) || 0
  const sellingPrice = Number(data?.sellingPrice) || 0
  const hasDiscount = price > sellingPrice && sellingPrice > 0
  const discountPercent = hasDiscount ? Math.round(((price - sellingPrice) / price) * 100) : 0

  return (
    <>
      <article className="card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card-hover">
        <div className="relative aspect-square overflow-hidden bg-ink-100">
          {imageFailed || !data?.productImage?.[0] ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-400">
              <FiImage className="h-7 w-7" aria-hidden="true" />
              <span className="text-xs">No image</span>
            </div>
          ) : (
            <img
              src={data.productImage[0]}
              alt={data?.productName || ''}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out-soft group-hover:scale-105"
            />
          )}

          {hasDiscount && (
            <span className="badge-discount absolute left-2.5 top-2.5">
              {discountPercent}% off
            </span>
          )}

          {data?.productImage?.length > 1 && (
            <span className="badge-soft absolute bottom-2.5 left-2.5">
              {data.productImage.length} images
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-3.5">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink-900">
            {data?.productName}
          </h3>
          <p className="mt-1 truncate text-xs text-ink-500">{categoryLabel(data?.category)}</p>

          {data?.shopName && (
            <p className="mt-0.5 truncate text-xs text-ink-400">{data.shopName}</p>
          )}

          <div className="mt-auto pt-3">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-base font-bold text-ink-950">
                {displayNPRCurrency(sellingPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-ink-400 line-through">
                  {displayNPRCurrency(price)}
                </span>
              )}
            </div>

            {/* Was a hover-only <div> with an onClick, which meant it was
                invisible on touch devices and unreachable by keyboard. Also
                removed a "MOQ: 1 pc" badge for a field the model doesn't have. */}
            <button
              type="button"
              onClick={() => setEditProduct(true)}
              aria-label={`Edit ${data?.productName}`}
              className="btn-secondary btn-sm mt-3 w-full"
            >
              <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
          </div>
        </div>
      </article>

      {editProduct && (
        <AdminEditProduct
          productData={data}
          onClose={() => setEditProduct(false)}
          fetchdata={fetchdata}
        />
      )}
    </>
  )
}

export default AdminProductCard
