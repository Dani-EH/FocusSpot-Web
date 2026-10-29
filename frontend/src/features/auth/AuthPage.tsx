import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@mui/material/Button'
import { Field } from '../../components/FormField.tsx'
import { Feedback } from '../../components/Workspace.tsx'
import { api } from '../../lib/http.ts'
import { navigate, useAction } from '../../lib/hooks.ts'
import { useAuth } from './AuthContext.ts'
import { validatePasswordPair } from '../../lib/forms.ts'

export default function AuthPage({ register = false }: { register?: boolean }) {
  const { signIn } = useAuth()
  const [created, setCreated] = useState(false)
  const action = useAction()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (register) {
      validatePasswordPair(event.currentTarget, 'password')
      if (!event.currentTarget.reportValidity()) return
    }
    const values = new FormData(event.currentTarget)
    await action.run(async () => {
      const email = String(values.get('email')).trim()
      const password = String(values.get('password'))
      if (register) {
        await api.post('/users', { name: String(values.get('name')).trim(), email, password, ...(values.get('phone') ? { phone: String(values.get('phone')).trim() } : {}) })
        setCreated(true)
      } else {
        await signIn(email, password)
        navigate('/explore')
      }
    }, register ? 'Your account is ready. You can now sign in.' : '')
  }
  return <section className="auth-layout">
    <div className="auth-intro"><h1>{register ? 'Make room for better focus.' : 'Welcome back.'}</h1><p>{register ? 'Keep your favorite places close, and share new spaces with the community.' : 'Sign in to save your places, suggest new spots and pick up where you left off.'}</p><a href="#/explore">Keep exploring as a guest →</a></div>
    <div className="form-panel auth-panel"><h2>{register ? 'Create an account' : 'Sign in'}</h2><p className="muted">{register ? 'A few details, and you’re ready to get started.' : 'Your next focus spot is waiting.'}</p>
      <Feedback error={action.error} success={action.success} />
      {created ? <Button href="#/login" variant="contained">Sign in to your account</Button> : <form onSubmit={submit} onInput={event => { if (register) validatePasswordPair(event.currentTarget, 'password') }} className="stack-form"><fieldset disabled={action.busy}>
        {register ? <Field label="Full name" name="name" autoComplete="name" required maxLength={100} /> : null}
        <Field label="Email address" name="email" type="email" autoComplete="email" required maxLength={254} />
        {register ? <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" pattern="\+[1-9][0-9]{6,14}" hint="International format, e.g. +96170123456" /> : null}
        <Field label="Password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : 1} maxLength={128} hint={register ? 'Use 8–128 characters.' : undefined} />
        {register ? <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} /> : null}
        <Button type="submit" variant="contained" fullWidth disabled={action.busy}>{action.busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</Button>
      </fieldset></form>}
      <p className="auth-switch">{register ? 'Already have an account?' : 'New to FocusSpot?'} <a href={register ? '#/login' : '#/register'}>{register ? 'Sign in' : 'Create an account'}</a></p>
    </div>
  </section>
}
