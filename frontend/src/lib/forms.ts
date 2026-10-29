export function validatePasswordPair(form: HTMLFormElement, passwordName: string) {
  const password = form.elements.namedItem(passwordName) as HTMLInputElement | null
  const confirmation = form.elements.namedItem('confirmPassword') as HTMLInputElement | null
  if (password && confirmation) confirmation.setCustomValidity(confirmation.value && confirmation.value !== password.value ? 'Passwords do not match.' : '')
}
