import { useEffect, useState } from 'react'
import fetchCategoryWiseProduct from '../helpers/fetchCategoryWiseProduct'

/**
 * Loads products for a category.
 *
 * Every listing component previously inlined this same fetch with
 * `useEffect(..., [])` — meaning the list never refreshed when the `category`
 * prop changed. That showed stale recommendations when navigating from one
 * product to another in a different category. Depending on `category` fixes it,
 * and the cancellation flag stops a slow response from overwriting a newer one.
 */
const useCategoryProducts = (category) => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!category) {
      setProducts([])
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)

    fetchCategoryWiseProduct(category)
      .then((response) => {
        if (cancelled) return
        setProducts(Array.isArray(response?.data) ? response.data : [])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [category])

  return { products, loading }
}

export default useCategoryProducts
