import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { FiCamera, FiTrash2, FiUser } from 'react-icons/fi'

import SummaryApi from '../common'
import imageTobase64 from '../helpers/imageTobase64'
import AuthLayout from '../components/auth/AuthLayout'
import FormField from '../components/ui/FormField'
import PasswordInput from '../components/ui/PasswordInput'
import PasswordRequirements, {
  firstUnmetRule,
  isPasswordValid,
} from '../components/auth/PasswordRequirements'

/* A pragmatic email shape check. The previous rule was
   /^[a-zA-Z0-9]*\d+[a-zA-Z]*@gmail\.com$/i — it accepted Gmail addresses only,
   and only those containing a digit, so "aarti@gmail.com" and every work or
   custom-domain address were rejected outright. The server applies no email
   format rule at all, so that restriction was invented purely on the client. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const MAX_AVATAR_BYTES = 5 * 1024 * 1024

const Signup = () => {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    profilePic: '',
  })

  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: '' }))
    setFormError('')
  }

  const handleAvatarSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }

    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('That image is larger than 5MB. Please choose a smaller one.')
      return
    }

    try {
      const base64 = await imageTobase64(file)
      setForm((previous) => ({ ...previous, profilePic: base64 }))
    } catch (error) {
      toast.error('Could not read that image. Please try another.')
    } finally {
      e.target.value = ''
    }
  }

  const validate = () => {
    const nextErrors = {}

    if (!form.name.trim()) {
      nextErrors.name = 'Please enter your name.'
    } else if (!/^[\p{L}\s'-]+$/u.test(form.name.trim())) {
      // Unicode-aware, and allows apostrophes and hyphens — the old rule was
      // /^[a-zA-Z\s]+$/, which rejected "O'Brien", "Anne-Marie" and any name
      // written in a non-Latin script.
      nextErrors.name = 'Please use letters, spaces, apostrophes or hyphens only.'
    }

    if (!form.email.trim()) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.'
    }

    if (!form.password) {
      nextErrors.password = 'Please choose a password.'
    } else if (!isPasswordValid(form.password)) {
      nextErrors.password = `Your password still needs: ${firstUnmetRule(form.password)?.toLowerCase()}.`
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.'
    } else if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'These passwords do not match.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')

    if (!validate()) return

    setSubmitting(true)
    try {
      const response = await fetch(SummaryApi.Signup.url, {
        method: SummaryApi.Signup.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          profilePic: form.profilePic,
        }),
      })
      const result = await response.json()

      if (result?.success) {
        toast.success(result.message || 'Account created. Please sign in.')
        navigate('/login')
      } else {
        setFormError(result?.message || 'Could not create your account.')
      }
    } catch (error) {
      setFormError('Could not reach the server. Please check your connection.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      wide
      title="Create your account"
      subtitle="Save your orders, track deliveries and check out faster."
      footer={
        <p className="text-sm text-ink-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-clay-700 transition-colors hover:text-clay-800"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {formError}
          </div>
        )}

        {/* --- Avatar (optional) --- */}
        <div className="flex items-center gap-4">
          <div className="relative">
            {form.profilePic ? (
              /* Decorative: the adjacent "Profile picture" text already labels
                 this, and an arbitrary upload has no useful text alternative. */
              <img
                src={form.profilePic}
                alt=""
                className="h-16 w-16 rounded-full object-cover ring-1 ring-ink-200"
              />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink-100 text-ink-400 ring-1 ring-ink-200">
                <FiUser className="h-6 w-6" aria-hidden="true" />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-900">Profile picture</p>
            <p className="mt-0.5 text-xs text-ink-500">Optional. JPG or PNG, up to 5MB.</p>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label
                htmlFor="profilePic"
                className="btn-secondary btn-sm cursor-pointer"
              >
                <FiCamera className="h-3.5 w-3.5" aria-hidden="true" />
                {form.profilePic ? 'Change' : 'Choose image'}
                <input
                  id="profilePic"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarSelect}
                  className="hidden"
                />
              </label>

              {form.profilePic && (
                <button
                  type="button"
                  onClick={() => setForm((previous) => ({ ...previous, profilePic: '' }))}
                  className="btn-ghost btn-sm text-red-700 hover:bg-red-50"
                >
                  <FiTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <hr className="border-ink-200" />

        <FormField id="signup-name" label="Full name" error={errors.name} required>
          <input
            name="name"
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Your name"
            className="input"
          />
        </FormField>

        <FormField id="signup-email" label="Email address" error={errors.email} required>
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            className="input"
          />
        </FormField>

        <div>
          <FormField id="signup-password" label="Password" error={errors.password} required>
            <PasswordInput
              name="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Choose a password"
            />
          </FormField>

          {/* Live checklist, so requirements are visible while typing rather
              than only revealed as an error after submitting */}
          <PasswordRequirements value={form.password} className="mt-3" />
        </div>

        <FormField
          id="signup-confirm"
          label="Confirm password"
          error={errors.confirmPassword}
          required
        >
          <PasswordInput
            name="confirmPassword"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter your password"
          />
        </FormField>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary btn-lg w-full justify-center"
        >
          {submitting ? 'Creating your account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default Signup
