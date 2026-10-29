import { useId } from 'react'
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

export function Field({ label, hint, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return <div className="form-field"><label htmlFor={inputId}>{label}</label><input {...props} id={inputId} aria-describedby={hint ? `${inputId}-hint` : undefined} />{hint ? <small id={`${inputId}-hint`}>{hint}</small> : null}</div>
}
export function SelectField({ label, options, id, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: { value: string; label: string }[] }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return <div className="form-field"><label htmlFor={inputId}>{label}</label><select {...props} id={inputId}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
}
export function TextArea({ label, id, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return <div className="form-field"><label htmlFor={inputId}>{label}</label><textarea rows={3} {...props} id={inputId} /></div>
}
