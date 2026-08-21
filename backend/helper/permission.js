import userModel from "../models/userModel.js"

/**
 * Is this user allowed to create and edit products?
 *
 * Note this is async, so callers MUST await it. Both call sites used to do
 * `if (!uploadProductPermission(id))` — an async function returns a Promise,
 * a Promise is always truthy, so the negation was always false and the guard
 * was dead code. Any signed-in customer could publish and edit products.
 *
 * A missing user now returns false instead of throwing on `user.role`, which
 * previously turned a deleted or bogus id into a 500.
 */
const uploadProductPermission = async (userId) => {
    if (!userId) return false

    const user = await userModel.findById(userId).select("role")

    return user?.role === 'ADMIN'
}

export default uploadProductPermission
