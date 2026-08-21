import React from 'react'
import { Link } from 'react-router-dom'

/* `useNavigate` was called and the result never used. Harmless locally, but CRA
   treats warnings as errors when CI=true — which Vercel sets — so it failed the
   production build. */
const Introduction = () => {
  return (
    <div>Introduction
     <nav>
        <Link to={"/"}>second</Link>
     </nav>
     </div>
  )
}

export default Introduction