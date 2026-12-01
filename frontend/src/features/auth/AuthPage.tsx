import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { Field } from '../../components/FormField.tsx'
import { Feedback } from '../../components/Workspace.tsx'
import { api } from '../../lib/http.ts'
import { navigate, useAction } from '../../lib/hooks.ts'
import { useAuth } from './AuthContext.ts'
import { validatePasswordPair } from '../../lib/forms.ts'

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()

export default function AuthPage({ register = false }: { register?: boolean }) {
  const { signIn, signInWithGoogle } = useAuth()
  const [created, setCreated] = useState(false)
  const [googleError, setGoogleError] = useState('')
  const [googleButtonWidth, setGoogleButtonWidth] = useState(0)
  const googleButtonContainer = useRef<HTMLDivElement>(null)
  const showGoogleSignIn = Boolean(googleClientId) && !created
  const action = useAction()

  useEffect(() => {
    const container = googleButtonContainer.current
    if (!showGoogleSignIn || !container) return
    const observer = new ResizeObserver(([entry]) => {
      setGoogleButtonWidth(Math.floor(entry.contentRect.width))
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [showGoogleSignIn])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (register) {
      validatePasswordPair(event.currentTarget, 'password')
      if (!event.currentTarget.reportValidity()) return
    }
    setGoogleError('')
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
  function completeGoogleSignIn(credential?: string) {
    if (action.busy) return
    if (!credential) {
      setGoogleError('Google sign-in could not finish. Please try again.')
      return
    }
    setGoogleError('')
    void action.run(async () => {
      await signInWithGoogle(credential)
      navigate('/explore')
    })
  }
  return <section className="auth-layout">
    <div className="auth-intro"><h1>{register ? 'Make room for better focus.' : 'Welcome back.'}</h1><p>{register ? 'Keep your favorite places close, and share new spaces with the community.' : 'Sign in to save your places, suggest new spots and pick up where you left off.'}</p><a href="#/explore">Keep exploring as a guest →</a></div>
    <div className="form-panel auth-panel"><h2>{register ? 'Create an account' : 'Sign in'}</h2><p className="muted">{register ? 'A few details, and you’re ready to get started.' : 'Your next focus spot is waiting.'}</p>
      <Feedback error={googleError || action.error} success={action.success} />
      {created ? <Button href="#/login" variant="contained">Sign in to your account</Button> : <form onSubmit={submit} onInput={event => { if (register) validatePasswordPair(event.currentTarget, 'password') }} className="stack-form"><fieldset disabled={action.busy}>
        {register ? <Field label="Full name" name="name" autoComplete="name" required maxLength={100} /> : null}
        <Field label="Email address" name="email" type="email" autoComplete="email" required maxLength={254} />
        {register ? <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" pattern="\+[1-9][0-9]{6,14}" hint="International format, e.g. +96170123456" /> : null}
        <Field label="Password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : 1} maxLength={128} hint={register ? 'Use 8–128 characters.' : undefined} />
        {register ? <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} /> : null}
        <Button type="submit" variant="contained" fullWidth className={showGoogleSignIn ? 'auth-choice' : undefined} disabled={action.busy}>{action.busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</Button>
      </fieldset></form>}
      {showGoogleSignIn ? <>
        <Divider className="auth-choice" sx={{ my: 2, color: 'text.secondary', fontSize: '0.875rem' }}>or</Divider>
        <div className="auth-choice auth-google-button" ref={googleButtonContainer}>
          {googleButtonWidth > 0 ? <GoogleOAuthProvider clientId={googleClientId} onScriptLoadError={() => setGoogleError('Google sign-in could not load. You can continue with email and password.')}>
            <GoogleLogin width={googleButtonWidth} size={register ? 'medium' : 'large'} text={register ? 'signup_with' : 'signin_with'} onSuccess={result => completeGoogleSignIn(result.credential)} onError={() => completeGoogleSignIn()} />
          </GoogleOAuthProvider> : null}
        </div>
      </> : null}
      <p className="auth-switch">{register ? 'Already have an account?' : 'New to FocusSpot?'} <a href={register ? '#/login' : '#/register'}>{register ? 'Sign in' : 'Create an account'}</a></p>
    </div>
  </section>
}
