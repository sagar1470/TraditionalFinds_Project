import React, { useCallback, useEffect, useMemo, useState } from 'react'
import moment from 'moment'
import { toast } from 'react-toastify'
import { FiEdit2, FiSearch, FiUsers } from 'react-icons/fi'

import SummaryApi from '../common'
import ROLE from '../common/role'
import ChangeUserRole from '../components/ChangeUserRole'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import { fetchWithAuth } from '../helpers/authToken'

const ROLE_STYLES = {
  [ROLE.ADMIN]: 'bg-clay-700 text-white',
  [ROLE.SELLER]: 'bg-brass-200 text-brass-900',
  [ROLE.GENERAL]: 'bg-ink-100 text-ink-700',
}

const RoleBadge = ({ role }) => (
  <span className={`badge ${ROLE_STYLES[role] || 'bg-ink-100 text-ink-700'}`}>
    {role || 'unknown'}
  </span>
)

const AllUsers = () => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [editingUser, setEditingUser] = useState(null)

  const fetchAllUsers = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetchWithAuth(SummaryApi.AllUser.url, {
        method: SummaryApi.AllUser.method,
        credentials: 'include',
      })
      const result = await response.json()

      if (result?.success) {
        setUsers(Array.isArray(result.data) ? result.data : [])
      } else {
        toast.error(result?.message || 'Could not load users')
        setUsers([])
      }
    } catch (error) {
      toast.error('Network error while loading users')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAllUsers()
  }, [fetchAllUsers])

  // Client-side filter — useful once the list grows past a screenful
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return users
    return users.filter(
      (user) =>
        user?.name?.toLowerCase().includes(term) || user?.email?.toLowerCase().includes(term)
    )
  }, [users, query])

  return (
    <div>
      <PageHeader
        title="Users"
        description="Everyone registered on the store. Change a role to grant or revoke access."
        meta={loading ? undefined : `${users.length} total`}
        actions={
          <div className="relative">
            <label htmlFor="user-search" className="sr-only">
              Search users
            </label>
            <FiSearch
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <input
              id="user-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or email"
              className="input w-full pl-10 sm:w-72"
            />
          </div>
        }
      />

      {loading && (
        <div className="card divide-y divide-ink-100 overflow-hidden">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4 p-4">
              <div className="skeleton h-4 w-6" />
              <div className="skeleton h-4 flex-1" />
              <div className="skeleton hidden h-4 w-48 sm:block" />
              <div className="skeleton h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      )}

      {!loading && users.length === 0 && (
        <EmptyState
          icon={FiUsers}
          title="No users yet"
          description="Registered customers will appear here as soon as they sign up."
        />
      )}

      {!loading && users.length > 0 && filtered.length === 0 && (
        <EmptyState
          icon={FiSearch}
          title={`No users match “${query}”`}
          description="Try a different name or email address."
          actionLabel="Clear search"
          onAction={() => setQuery('')}
        />
      )}

      {!loading && filtered.length > 0 && (
        <>
          {/* --- Desktop table --- */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Registered users</caption>
                <thead>
                  <tr className="border-b border-ink-200 bg-ink-50">
                    <th scope="col" className="px-4 py-3 font-semibold text-ink-700">
                      #
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-ink-700">
                      Name
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-ink-700">
                      Email
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-ink-700">
                      Role
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-ink-700">
                      Joined
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold text-ink-700">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-ink-100">
                  {filtered.map((user, index) => (
                    <tr key={user._id} className="transition-colors hover:bg-ink-50">
                      <td className="px-4 py-3 text-ink-500">{index + 1}</td>
                      <td className="px-4 py-3 font-medium text-ink-900">{user?.name}</td>
                      <td className="px-4 py-3 text-ink-600">{user?.email}</td>
                      <td className="px-4 py-3">
                        <RoleBadge role={user?.role} />
                      </td>
                      <td className="px-4 py-3 text-ink-500">
                        {user?.createdAt ? moment(user.createdAt).format('ll') : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setEditingUser(user)}
                          aria-label={`Change role for ${user?.name}`}
                          className="btn-secondary btn-sm"
                        >
                          <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Role
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* --- Mobile cards. A 700px-min-width table is unusable on a phone,
                  which is what this page used to render. --- */}
          <ul className="space-y-3 md:hidden">
            {filtered.map((user) => (
              <li key={user._id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink-900">{user?.name}</p>
                    <p className="mt-0.5 truncate text-sm text-ink-600">{user?.email}</p>
                    <p className="mt-2 text-xs text-ink-500">
                      Joined {user?.createdAt ? moment(user.createdAt).format('ll') : '—'}
                    </p>
                  </div>
                  <RoleBadge role={user?.role} />
                </div>

                <button
                  type="button"
                  onClick={() => setEditingUser(user)}
                  className="btn-secondary btn-sm mt-4 w-full"
                >
                  <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Change role
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {editingUser && (
        <ChangeUserRole
          onClose={() => setEditingUser(null)}
          name={editingUser.name}
          email={editingUser.email}
          role={editingUser.role}
          userId={editingUser._id}
          onUpdated={fetchAllUsers}
        />
      )}
    </div>
  )
}

export default AllUsers
