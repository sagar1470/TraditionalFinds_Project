import userModel from "../../models/userModel.js"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Updates a user record.
 *
 * Serves two callers:
 *   - the admin panel, which sends { userId, role }
 *   - a signed-in user editing their own profile, which sends { name, email, profilePic }
 *
 * The target is always the session user unless an admin explicitly names
 * someone else. Previously the session user was looked up and then never
 * checked, so any signed-in customer could POST { userId, role: "ADMIN" } and
 * promote themselves — or overwrite another account.
 */
async function updateUser(req, res) {
    try {
        const sessionUser = await userModel.findById(req.userId).select("-password")

        if (!sessionUser) {
            return res.status(401).json({
                message: "Session no longer valid. Please sign in again.",
                error: true,
                success: false,
            })
        }

        const isAdmin = sessionUser.role === "ADMIN"
        const { userId, email, name, role, profilePic } = req.body

        // Only an admin may act on another account, whatever the body claims.
        const targetId = isAdmin && userId ? String(userId) : String(req.userId)

        const payload = {}

        if (typeof name === "string" && name.trim()) {
            payload.name = name.trim()
        }

        if (typeof email === "string" && email.trim()) {
            const nextEmail = email.trim()

            if (!EMAIL_PATTERN.test(nextEmail)) {
                return res.status(400).json({
                    message: "Please enter a valid email address.",
                    error: true,
                    success: false,
                })
            }

            // The schema has a unique index on email, so without this check a
            // duplicate surfaced as a raw Mongo E11000 string in a 500.
            // Matched case-insensitively, but stored as typed so existing
            // sign-in credentials keep working.
            const escaped = nextEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
            const existing = await userModel
                .findOne({ email: { $regex: `^${escaped}$`, $options: "i" } })
                .select("_id")

            if (existing && String(existing._id) !== targetId) {
                return res.status(400).json({
                    message: "That email address is already in use.",
                    error: true,
                    success: false,
                })
            }

            payload.email = nextEmail
        }

        // An empty string clears the picture, so test for presence rather than
        // truthiness.
        if (typeof profilePic === "string") {
            payload.profilePic = profilePic.trim()
        }

        if (role && isAdmin) {
            payload.role = role
        }

        if (Object.keys(payload).length === 0) {
            return res.status(400).json({
                message: "There was nothing to update.",
                error: true,
                success: false,
            })
        }

        // `new: true` so the response carries the saved values; the old version
        // returned the pre-update document, which made the data stale.
        const updatedUser = await userModel
            .findByIdAndUpdate(targetId, payload, { new: true, runValidators: true })
            .select("-password")

        if (!updatedUser) {
            return res.status(404).json({
                message: "That user no longer exists.",
                error: true,
                success: false,
            })
        }

        res.status(200).json({
            message: "Profile updated successfully",
            data: updatedUser,
            success: true,
            error: false,
        })
    } catch (err) {
        res.status(500).json({
            message: err.message || err,
            error: true,
            success: false,
        })
    }
}

export default updateUser;
