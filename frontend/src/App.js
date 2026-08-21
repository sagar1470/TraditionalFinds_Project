import { useCallback, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import './App.css'
import Header from './components/Header'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import SummaryApi from './common'
import Context from './context'
import { setUserDetails } from './store/userSlice'

function App() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state?.user?.user)
  const [cartProductCount, setCartProductCount] = useState(0)

  /* Tracks whether the initial "who am I?" request has settled.
     Guarded routes need this: `user` is null both while the request is in
     flight and when nobody is signed in, so without it the admin panel
     redirected signed-in admins to the homepage on every page refresh. */
  const [authChecked, setAuthChecked] = useState(false)

  /* Both of these hit endpoints that legitimately 401 for signed-out visitors.
     The previous version called .json() on the response unguarded, so a failed
     request threw an unhandled rejection on every anonymous page load. */
  const fetchUserDetails = useCallback(async () => {
    try {
      const response = await fetch(SummaryApi.current_user.url, {
        method: SummaryApi.current_user.method,
        credentials: 'include',
      })
      const result = await response.json()

      if (result?.success) {
        dispatch(setUserDetails(result.data))
      }
    } catch (error) {
      // Signed out, or the API is unreachable — render the public UI either way.
      console.warn('Could not load user details:', error?.message)
    } finally {
      setAuthChecked(true)
    }
  }, [dispatch])

  const fetchUserAddToCart = useCallback(async () => {
    try {
      const response = await fetch(SummaryApi.addToCartProductCount.url, {
        method: SummaryApi.addToCartProductCount.method,
        credentials: 'include',
      })
      const result = await response.json()

      setCartProductCount(Number(result?.data?.count) || 0)
    } catch (error) {
      setCartProductCount(0)
    }
  }, [])

  useEffect(() => {
    fetchUserDetails()
  }, [fetchUserDetails])

  // Re-read the cart whenever the signed-in identity changes, so the badge is
  // correct after signing in or out rather than only on first mount.
  useEffect(() => {
    if (user?._id) {
      fetchUserAddToCart()
    } else {
      setCartProductCount(0)
    }
  }, [user?._id, fetchUserAddToCart])

  return (
    <Context.Provider
      value={{
        fetchUserDetails,
        cartProductCount,
        fetchUserAddToCart,
        authChecked,
      }}
    >
      <ScrollToTop />

      {/* Lets keyboard and screen-reader users jump past the nav */}
      <a
        href="#main-content"
        className="sr-only-focusable fixed left-4 top-4 z-[100] rounded-full bg-clay-800 px-5 py-2.5 text-sm font-semibold text-white shadow-lg"
      >
        Skip to main content
      </a>

      <div className="flex min-h-screen flex-col">
        <Header />

        <main id="main-content" className="flex-1">
          <Outlet />
        </main>

        <Footer />
      </div>

      <ToastContainer
        position="top-right"
        autoClose={2800}
        limit={3}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        pauseOnHover={false}
        draggable={false}
        hideProgressBar
        theme="light"
        className="tf-toast-container"
        toastClassName="tf-toast"
        bodyClassName="tf-toast__body"
        aria-label="Notifications"
      />
    </Context.Provider>
  )
}

export default App
