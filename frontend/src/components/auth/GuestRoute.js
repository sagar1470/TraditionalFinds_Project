import React, { useContext } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'

import Context from '../../context'

/**
 * Wrapper for pages that only make sense when nobody is signed in — sign in and
 * sign up. Without it those routes stayed reachable after signing in (the header
 * hides the "Sign in" button, but typing /login or using the back button still
 * rendered the form and happily issued a second session).
 *
 * `authChecked` matters here for the same reason it does in AdminPanel: `user`
 * is null both while App's "who am I?" request is in flight and when the visitor
 * really is signed out. Deciding before that request settles would flash the
 * sign-in form to signed-in people on every refresh of /login.
 */
const AUTH_PATHS = ['/login', '/signup']

const GuestRoute = ({ children, redirectTo = '/' }) => {
  const user = useSelector((state) => state?.user?.user)
  const { authChecked } = useContext(Context)
  const location = useLocation()

  if (!authChecked) {
    return (
      <div className="container-page py-20">
        <div className="mx-auto max-w-sm space-y-3 text-center">
          <div className="skeleton mx-auto h-10 w-10 rounded-full" />
          <div className="skeleton mx-auto h-4 w-40" />
          <p className="sr-only">Checking whether you are already signed in…</p>
        </div>
      </div>
    )
  }

  if (user?._id) {
    /* Someone who followed a "please sign in" redirect and turned out to already
       have a session gets sent on to where they were originally going. The
       AUTH_PATHS check stops a stale `from` value bouncing between auth pages. */
    const from = location.state?.from
    const destination = from && !AUTH_PATHS.includes(from) ? from : redirectTo

    return <Navigate to={destination} replace />
  }

  return children ?? <Outlet />
}

export default GuestRoute
