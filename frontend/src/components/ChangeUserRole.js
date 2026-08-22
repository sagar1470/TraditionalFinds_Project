import React, { useState } from 'react'
import { toast } from 'react-toastify'

import ROLE from '../common/role'
import SummaryApi from '../common'
import Modal from './ui/Modal'
import { fetchWithAuth } from '../helpers/authToken'

const ROLE_DESCRIPTIONS = {
  [ROLE.ADMIN]: 'Full access to the admin panel: products, orders and user roles.',
  [ROLE.SELLER]: 'Can be credited as the seller on listings.',
  [ROLE.GENERAL]: 'Standard customer account. No admin access.',
}

const ChangeUserRole = ({ name, email, role, userId, onClose, onUpdated }) => {
  const [selectedRole, setSelectedRole] = useState(role || ROLE.GENERAL)
  const [saving, setSaving] = useState(false)

  const updateUserRole = async () => {
    setSaving(true)
    try {
      const response = await fetchWithAuth(SummaryApi.updateUser.url, {
        method: SummaryApi.updateUser.method,
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userId, role: selectedRole }),
      })
      const result = await response.json()

      if (result?.success) {
        toast.success(result.message || 'Role updated')
        onUpdated?.()
        onClose()
      } else {
        // The old version only handled the success branch, so a rejected
        // update looked identical to a successful one: nothing happened.
        toast.error(result?.message || 'Could not update the role')
      }
    } catch (error) {
      toast.error('Network error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const unchanged = selectedRole === role

  return (
    <Modal
      onClose={onClose}
      title="Change user role"
      description="This takes effect the next time they load the site."
      size="md"
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">
            Cancel
          </button>
          <button
            type="button"
            onClick={updateUserRole}
            disabled={saving || unchanged}
            className="btn-primary flex-1 justify-center"
          >
            {saving ? 'Saving…' : 'Save role'}
          </button>
        </div>
      }
    >
      <div className="rounded-xl bg-ink-50 p-4">
        <dl className="space-y-1.5 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-ink-600">Name</dt>
            <dd className="min-w-0 truncate text-ink-900">{name}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-ink-600">Email</dt>
            <dd className="min-w-0 truncate text-ink-900">{email}</dd>
          </div>
        </dl>
      </div>

      {/* Radio cards rather than a bare <select>: granting admin rights is
          consequential, so the effect of each option is spelled out. */}
      <fieldset className="mt-5">
        <legend className="label">Role</legend>

        <div className="space-y-2">
          {Object.values(ROLE).map((roleOption) => (
            <label
              key={roleOption}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                selectedRole === roleOption
                  ? 'border-clay-600 bg-clay-50'
                  : 'border-ink-200 hover:border-ink-300 hover:bg-ink-50'
              }`}
            >
              <input
                type="radio"
                name="role"
                value={roleOption}
                checked={selectedRole === roleOption}
                onChange={() => setSelectedRole(roleOption)}
                className="mt-0.5 h-4 w-4 border-ink-300 text-clay-700 focus:ring-clay-600"
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink-900">{roleOption}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-ink-600">
                  {ROLE_DESCRIPTIONS[roleOption]}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {selectedRole === ROLE.ADMIN && role !== ROLE.ADMIN && (
        <p className="mt-4 rounded-xl border border-brass-200 bg-brass-50 px-4 py-3 text-xs text-brass-900">
          This grants full administrative access, including the ability to change other
          users' roles.
        </p>
      )}
    </Modal>
  )
}

export default ChangeUserRole
