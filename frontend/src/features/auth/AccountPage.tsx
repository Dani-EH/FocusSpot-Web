import type { FormEvent } from 'react'
import Button from '@mui/material/Button'
import { Field } from '../../components/FormField.tsx'
import { Feedback, PageHeading } from '../../components/Workspace.tsx'
import { useAction } from '../../lib/hooks.ts'
import { privateApi } from '../../lib/http.ts'
import type { User } from '../../lib/models.ts'
import { useAuth } from './AuthContext.ts'
import { validatePasswordPair } from '../../lib/forms.ts'

export default function AccountPage() {
  const { user, setUser } = useAuth()
  const profile = useAction()
  const password = useAction()
  if (!user) return null
  const usesGoogle = user.signInMethod === 'google'
  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    await profile.run(async () => {
      const { data } = await privateApi.patch<User>('/users/me', {
        name: String(values.get('name')).trim(),
        ...(usesGoogle ? {} : { email: String(values.get('email')).trim() }),
        phone: String(values.get('phone')).trim() || null,
      })
      setUser(data)
    }, 'Profile updated.')
  }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    validatePasswordPair(event.currentTarget, 'newPassword')
    if (!event.currentTarget.reportValidity()) return
    const form = event.currentTarget
    const values = new FormData(form)
    await password.run(async () => {
      await privateApi.patch('/users/me/password', { currentPassword: values.get('currentPassword'), newPassword: values.get('newPassword') })
      form.reset()
    }, 'Password changed. Your existing sign-ins remain valid until they expire.')
  }
  return <div className="workspace"><PageHeading title="Your account" description="Keep your details up to date and your account secure." />
    <div className="account-grid">
      <section className="form-panel"><h2>Personal details</h2><p className="muted">Account access: {user.role === 'USER' ? 'User' : user.role === 'STAFF' ? 'Staff' : 'Administrator'}</p><Feedback {...profile} />
        <form onSubmit={saveProfile} className="stack-form" key={`${user.id}:${user.name}:${user.email}:${user.phone}`}><fieldset disabled={profile.busy}>
          <Field label="Full name" name="name" defaultValue={user.name} required maxLength={100} autoComplete="name" />
          <Field label="Email address" name="email" type="email" defaultValue={user.email} required maxLength={254} autoComplete="email" readOnly={usesGoogle} />
          <Field label="Phone (optional)" name="phone" type="tel" defaultValue={user.phone || ''} pattern="\+[1-9][0-9]{6,14}" hint="Leave blank to remove your phone number." autoComplete="tel" />
          <Button type="submit" variant="contained" disabled={profile.busy}>{profile.busy ? 'Saving…' : 'Save profile'}</Button>
        </fieldset></form>
      </section>
      {usesGoogle ? <section className="form-panel"><h2>Sign-in method</h2><p className="muted">This FocusSpot account signs in with Google. Manage your password in your Google Account.</p></section> : <section className="form-panel"><h2>Change password</h2><p className="muted">Choose a password with at least eight characters.</p><Feedback {...password} />
        <form onSubmit={changePassword} onInput={event => validatePasswordPair(event.currentTarget, 'newPassword')} className="stack-form"><fieldset disabled={password.busy}>
          <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" required maxLength={128} />
          <Field label="New password" name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
          <Field label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
          <Button type="submit" variant="outlined" disabled={password.busy}>{password.busy ? 'Changing…' : 'Change password'}</Button>
        </fieldset></form>
      </section>}
    </div>
  </div>
}
