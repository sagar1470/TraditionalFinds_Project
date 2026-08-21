import React from 'react'
import ProductFormModal from './admin/ProductFormModal'

/**
 * "Add product" entry point.
 *
 * The form itself lives in ProductFormModal, shared with AdminEditProduct.
 * Kept as its own module so existing imports (AllProduct) don't need to change.
 */
const UploadProduct = ({ onClose, fetchdata }) => (
  <ProductFormModal mode="create" onClose={onClose} onSaved={fetchdata} />
)

export default UploadProduct
