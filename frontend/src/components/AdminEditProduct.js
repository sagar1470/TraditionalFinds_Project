import React from 'react'
import ProductFormModal from './admin/ProductFormModal'

/**
 * "Edit product" entry point.
 *
 * Shares its form with UploadProduct via ProductFormModal. The previous version
 * was a near-duplicate of the upload modal and seeded `sellerName` from a
 * non-existent `brandName` field, which wiped the seller on save.
 */
const AdminEditProduct = ({ onClose, productData, fetchdata }) => (
  <ProductFormModal
    mode="edit"
    product={productData}
    onClose={onClose}
    onSaved={fetchdata}
  />
)

export default AdminEditProduct
