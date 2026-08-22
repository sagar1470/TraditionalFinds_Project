import React, { useContext, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { FiCamera, FiTrash2, FiUser } from 'react-icons/fi'

import SummaryApi from '../common'
import Context from '../context'
import uploadImage from '../helpers/uploadImage'
import { setUserDetails } from '../store/userSlice'
import FormField from './ui/FormField'
import Modal from './ui/Modal'
import { fetchWithAuth } from '../helpers/authToken'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/**
 * Self-service profile editor: display name, email address and avatar.
 *
 * Posts to the existing /api/update-user endpoint with no userId, so the server
 * scopes the write to the session user from the auth cookie. Only changed
 * fields are sent, which keeps the email-uniqueness lookup off the hot path
 * when someone only swaps their photo.
 */
const EditProfileModal = ({ onClose }) => {
  const user = useSelector((state) => state?.user?.user)
  const dispatch = useDispatch()
  const { fetchUserDetails } = useContext(Context)
  const fileInputRef = useRef(null)

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    profilePic: user?.profilePic || '',
  })
  const [errors, setErrors] = useState({})
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: undefined }))
  }

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-picking the same file after a failure
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('That image is over 5MB. Please pick a smaller one.')
      return
    }

    setUploading(true)
    try {
      const uploaded = await uploadImage(file)

      if (uploaded?.url) {
        setForm((previous) => ({ ...previous, profilePic: uploaded.url }))
      } else {
        toast.error('The upload failed. Please try again.')
      }
    } catch (error) {
      toast.error('The upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const trimmedName = form.name.trim()
  const trimmedEmail = form.email.trim()

  const changed = {
    ...(trimmedName !== (user?.name || '') && { name: trimmedName }),
    ...(trimmedEmail !== (user?.email || '') && { email: trimmedEmail }),
    ...(form.profilePic !== (user?.profilePic || '') && { profilePic: form.profilePic }),
  }

  const hasChanges = Object.keys(changed).length > 0

  const handleSubmit = async (e) => {
    e.preventDefault()

    const nextErrors = {}
    if (!trimmedName) nextErrors.name = 'Please enter your name.'
    if (!trimmedEmail) nextErrors.email = 'Please enter your email address.'
    else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'That does not look like a valid email address.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    try {
      const response = await fetchWithAuth(SummaryApi.updateUser.url, {
        method: SummaryApi.updateUser.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(changed),
      })
      const result = await response.json()

      if (result?.success) {
        toast.success(result.message || 'Profile updated')

        // The endpoint returns the saved document (minus the password), so the
        // header updates without a second round trip.
        if (result.data?._id) {
          dispatch(setUserDetails(result.data))
        } else {
          await fetchUserDetails?.()
        }

        onClose()
      } else {
        toast.error(result?.message || 'Could not update your profile.')
      }
    } catch (error) {
      toast.error('Network error. Please check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }

  const busy = saving || uploading
  const initial = trimmedName.charAt(0).toUpperCase()

  return (
    <Modal
      onClose={onClose}
      title="Edit profile"
      description="Update the name, email and photo shown on your account."
      size="md"
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">
            Cancel
          </button>
          <button
            type="submit"
            form="edit-profile-form"
            disabled={busy || !hasChanges}
            className="btn-primary flex-1 justify-center"
          >
            {saving ? 'Saving…' : uploading ? 'Uploading photo…' : 'Save changes'}
          </button>
        </div>
      }
    >
      <form id="edit-profile-form" onSubmit={handleSubmit} className="space-y-5">
        {/* --- Avatar --- */}
        <div className="flex items-center gap-4">
          <span className="relative shrink-0">
            {form.profilePic ? (
              <img
                src={form.profilePic}
                alt=""
                className="h-20 w-20 rounded-full object-cover ring-1 ring-ink-200"
              />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-clay-700 text-2xl font-semibold text-white">
                {initial || <FiUser className="h-7 w-7" aria-hidden="true" />}
              </span>
            )}

            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink-950/50 text-[10px] font-semibold text-white">
                Uploading…
              </span>
            )}
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="btn-secondary btn-sm"
              >
                <FiCamera className="h-4 w-4" aria-hidden="true" />
                {form.profilePic ? 'Change photo' : 'Add photo'}
              </button>

              {form.profilePic && (
                <button
                  type="button"
                  onClick={() => setForm((previous) => ({ ...previous, profilePic: '' }))}
                  className="btn-sm inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
                >
                  <FiTrash2 className="h-4 w-4" aria-hidden="true" />
                  Remove
                </button>
              )}
            </div>

            <p className="mt-2 text-xs text-ink-500">PNG or JPG, up to 5MB.</p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoSelect}
            />
          </div>
        </div>

        {/* --- Details --- */}
        <FormField id="profile-name" label="Name" required error={errors.name}>
          <input
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            placeholder="Your full name"
            autoComplete="name"
            className="input"
          />
        </FormField>

        <FormField
          id="profile-email"
          label="Email"
          required
          error={errors.email}
          hint="You will sign in with this address from now on."
        >
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            autoComplete="email"
            className="input"
          />
        </FormField>
      </form>
    </Modal>
  )
}

export default EditProfileModal
