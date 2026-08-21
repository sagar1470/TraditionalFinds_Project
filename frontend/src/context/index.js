import { createContext } from "react";

/**
 * Default is an empty object rather than null so that components which
 * destructure the context (e.g. `const { fetchUserAddToCart } = useContext(Context)`)
 * degrade gracefully instead of throwing if they ever render outside the
 * provider. Consumers still guard their calls with `?.()`.
 */
const Context = createContext({})

export default Context
