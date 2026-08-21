import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Resets scroll position on navigation.
 *
 * Without this, moving from a long listing page into a product page dropped you
 * partway down the new page. Individual components were each calling a
 * scrollTop() helper to work around it; handling it once at the router level is
 * more reliable.
 *
 * Search param changes are ignored so that filtering or paging a listing doesn't
 * yank the user back to the top mid-interaction.
 */
const ScrollToTop = () => {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname])

  return null
}

export default ScrollToTop
