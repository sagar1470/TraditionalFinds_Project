import React, { useState } from 'react'
import { toast } from 'react-toastify'
import { FiTrash2, FiUploadCloud } from 'react-icons/fi'

import SummaryApi from '../../common'
import productCategory from '../../helpers/productCategory'
import uploadImage from '../../helpers/uploadImage'
import displayNPRCurrency from '../../helpers/displayCurrency'
import DisplayImage from '../DisplayImage'
import Modal from '../ui/Modal'
import { fetchWithAuth } from '../../helpers/authToken'

const EMPTY_PRODUCT = {
  productName: '',
  sellerName: '',
  category: '',
  productImage: [],
  description: '',
  price: '',
  sellingPrice: '',
  shopName: '',
}

/**
 * Create/edit product dialog.
 *
 * The upload and edit modals used to be two ~470-line files containing the same
 * form twice over (each with a couple of hundred lines of commented-out earlier
 * versions on top). This is the single implementation; `mode` decides the title,
 * endpoint and submit label.
 *
 * @param {'create'|'edit'} mode
 * @param {object}          product  existing record, required for edit
 * @param {() => void}      onClose
 * @param {() => void}      onSaved  called after a successful write
 */
const ProductFormModal = ({ mode = 'create', product, onClose, onSaved }) => {
  const isEdit = mode === 'edit'

  const [form, setForm] = useState(() =>
    isEdit
      ? {
          ...EMPTY_PRODUCT,
          ...product,
          // The old edit modal initialised this from `productData.brandName`, a
          // field that doesn't exist on the model — so opening the dialog blanked
          // the seller name and saving wrote the blank back.
          sellerName: product?.sellerName || '',
          productImage: product?.productImage || [],
        }
      : EMPTY_PRODUCT
  )

  const [uploadingCount, setUploadingCount] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [previewImage, setPreviewImage] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  /* The input has always carried `multiple`, but the old handler only ever read
     files[0], so selecting several images silently uploaded one. */
  const handleImageSelect = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    setUploadingCount(files.length)

    const results = await Promise.all(
      files.map(async (file) => {
        try {
          const uploaded = await uploadImage(file)
          return uploaded?.url || null
        } catch (error) {
          return null
        }
      })
    )

    const urls = results.filter(Boolean)
    const failed = results.length - urls.length

    if (urls.length > 0) {
      setForm((previous) => ({
        ...previous,
        productImage: [...previous.productImage, ...urls],
      }))
    }

    if (failed > 0) {
      toast.error(`${failed} image${failed === 1 ? '' : 's'} failed to upload`)
    }

    setUploadingCount(0)
    e.target.value = '' // allow re-selecting the same file
  }

  const removeImage = (index) => {
    setForm((previous) => ({
      ...previous,
      productImage: previous.productImage.filter((_, i) => i !== index),
    }))
  }

  const price = Number(form.price) || 0
  const sellingPrice = Number(form.sellingPrice) || 0
  const priceInverted = sellingPrice > 0 && price > 0 && sellingPrice > price
  const discountPercent =
    price > 0 && sellingPrice > 0 && sellingPrice < price
      ? Math.round(((price - sellingPrice) / price) * 100)
      : 0

  const isIncomplete =
    !form.productName.trim() ||
    !form.category ||
    !form.shopName.trim() ||
    !String(form.price).trim() ||
    form.productImage.length === 0

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (priceInverted) {
      toast.error('The selling price cannot be higher than the original price.')
      return
    }

    setSubmitting(true)
    try {
      const endpoint = isEdit ? SummaryApi.updateProduct : SummaryApi.uploadProduct
      const payload = {
        ...form,
        price: Number(form.price) || 0,
        sellingPrice: Number(form.sellingPrice) || Number(form.price) || 0,
        ...(isEdit ? { _id: product?._id } : {}),
      }

      const response = await fetch(endpoint.url, {
        method: endpoint.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json()

      if (result?.success) {
        toast.success(result.message || (isEdit ? 'Product updated' : 'Product published'))
        onSaved?.()
        onClose()
      } else {
        toast.error(result?.message || 'Something went wrong. Please try again.')
      }
    } catch (error) {
      toast.error('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const busy = submitting || uploadingCount > 0

  return (
    <>
      <Modal
        onClose={onClose}
        title={isEdit ? 'Edit product' : 'Add a product'}
        description={
          isEdit
            ? 'Changes go live on the storefront immediately.'
            : 'This will be published to the storefront straight away.'
        }
        size="xl"
        footer={
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary justify-center sm:flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-form"
              disabled={busy || isIncomplete}
              className="btn-primary justify-center sm:flex-1"
            >
              {submitting
                ? 'Saving…'
                : uploadingCount > 0
                  ? 'Waiting for images…'
                  : isEdit
                    ? 'Save changes'
                    : 'Publish product'}
            </button>
          </div>
        }
      >
        <form id="product-form" onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-2">
          {/* ---------------- Left: details ---------------- */}
          <div className="space-y-4">
            <div>
              <label htmlFor="productName" className="label">
                Product name <span className="text-clay-700">*</span>
              </label>
              <input
                id="productName"
                name="productName"
                type="text"
                value={form.productName}
                onChange={handleChange}
                placeholder="e.g. Hand-beaten copper water jug"
                className="input"
                required
              />
            </div>

            <div>
              <label htmlFor="category" className="label">
                Category <span className="text-clay-700">*</span>
              </label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="input"
                required
              >
                <option value="">Select a category</option>
                {productCategory.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sellerName" className="label">
                  Seller / artisan
                </label>
                <input
                  id="sellerName"
                  name="sellerName"
                  type="text"
                  value={form.sellerName}
                  onChange={handleChange}
                  placeholder="Maker's name"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="shopName" className="label">
                  Shop name <span className="text-clay-700">*</span>
                </label>
                <input
                  id="shopName"
                  name="shopName"
                  type="text"
                  value={form.shopName}
                  onChange={handleChange}
                  placeholder="Workshop or store"
                  className="input"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="price" className="label">
                  Original price <span className="text-clay-700">*</span>
                </label>
                <input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="0"
                  className="input"
                  required
                />
              </div>

              <div>
                <label htmlFor="sellingPrice" className="label">
                  Selling price
                </label>
                <input
                  id="sellingPrice"
                  name="sellingPrice"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.sellingPrice}
                  onChange={handleChange}
                  placeholder="Same as original"
                  aria-invalid={priceInverted}
                  aria-describedby="selling-price-help"
                  className="input"
                />
                <p
                  id="selling-price-help"
                  className={`mt-1.5 text-xs ${priceInverted ? 'text-red-700' : 'text-ink-500'}`}
                >
                  {priceInverted
                    ? 'Cannot be higher than the original price.'
                    : discountPercent > 0
                      ? `Shows as ${discountPercent}% off (${displayNPRCurrency(price - sellingPrice)} saved).`
                      : 'Leave blank to sell at the original price.'}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="description" className="label">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={5}
                value={form.description}
                onChange={handleChange}
                placeholder="Materials, dimensions, how it's made, care instructions…"
                className="input resize-y"
              />
            </div>
          </div>

          {/* ---------------- Right: images ---------------- */}
          <div className="space-y-4">
            <div>
              <span className="label">
                Product images <span className="text-clay-700">*</span>
              </span>

              <label
                htmlFor="productImageInput"
                className="group flex h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink-300 bg-ink-50 p-4 text-center transition-colors hover:border-clay-500 hover:bg-clay-50"
              >
                <FiUploadCloud
                  className="mb-2 h-8 w-8 text-ink-400 transition-colors group-hover:text-clay-600"
                  aria-hidden="true"
                />
                <span className="text-sm text-ink-700">
                  <span className="font-semibold text-clay-700">Choose images</span> or drop them
                  here
                </span>
                <span className="mt-1 text-xs text-ink-500">
                  PNG or JPG. You can select several at once.
                </span>
                <input
                  id="productImageInput"
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageSelect}
                />
              </label>

              {uploadingCount > 0 && (
                <p className="mt-2 text-xs text-ink-600" aria-live="polite">
                  Uploading {uploadingCount} image{uploadingCount === 1 ? '' : 's'}…
                </p>
              )}

              {form.productImage.length === 0 && uploadingCount === 0 && (
                <p className="mt-2 text-xs text-ink-500">
                  At least one image is required before publishing.
                </p>
              )}
            </div>

            {form.productImage.length > 0 && (
              <ul className="grid grid-cols-3 gap-3">
                {form.productImage.map((imageURL, index) => (
                  <li key={`${imageURL}-${index}`} className="relative">
                    <button
                      type="button"
                      onClick={() => setPreviewImage(imageURL)}
                      aria-label={`Preview image ${index + 1}`}
                      className="block aspect-square w-full overflow-hidden rounded-xl border border-ink-200 bg-white"
                    >
                      <img src={imageURL} alt="" className="h-full w-full object-cover" />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label={`Remove image ${index + 1}`}
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-white p-1.5 text-red-700 shadow-card transition-colors hover:bg-red-600 hover:text-white"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {index === 0 && (
                      <span className="badge-soft absolute bottom-1.5 left-1.5 px-2 py-0.5 text-[10px]">
                        Cover
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>
      </Modal>

      {previewImage && (
        <DisplayImage imgUrl={previewImage} onClose={() => setPreviewImage('')} />
      )}
    </>
  )
}

export default ProductFormModal
