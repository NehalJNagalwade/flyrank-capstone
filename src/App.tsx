import { useState, type FormEvent } from 'react'
import './App.css'

type Theme = 'system' | 'light' | 'dark'

type Settings = {
  displayName: string
  email: string
  theme: Theme | ''
  notifications: boolean
  bio: string
}

type FieldName = keyof Settings
type FieldErrors = Partial<Record<FieldName, string>>

const BIO_LIMIT = 160
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const initialSettings: Settings = {
  displayName: '',
  email: '',
  theme: '',
  notifications: true,
  bio: '',
}

const fieldOrder: FieldName[] = [
  'displayName',
  'email',
  'theme',
  'bio',
]

function validate(values: Settings): FieldErrors {
  const errors: FieldErrors = {}
  const displayName = values.displayName.trim()
  const email = values.email.trim()

  if (!displayName) {
    errors.displayName = 'Display name is required.'
  } else if (displayName.length < 2) {
    errors.displayName = 'Display name must be at least 2 characters.'
  } else if (displayName.length > 40) {
    errors.displayName = 'Display name must be 40 characters or fewer.'
  }

  if (!email) {
    errors.email = 'Email is required.'
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.theme) {
    errors.theme = 'Choose a theme.'
  }

  if (values.bio.length > BIO_LIMIT) {
    errors.bio = `Bio must be ${BIO_LIMIT} characters or fewer.`
  }

  return errors
}

function App() {
  const [values, setValues] = useState<Settings>(initialSettings)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitted, setSubmitted] = useState(false)
  const [saved, setSaved] = useState<Settings | null>(null)

  const errorCount = fieldOrder.filter((field) => errors[field]).length
  const bioOverLimit = values.bio.length > BIO_LIMIT

  function updateField<K extends FieldName>(key: K, value: Settings[K]) {
    const nextValues = { ...values, [key]: value }
    setValues(nextValues)
    setSaved(null)
    if (submitted) {
      setErrors(validate(nextValues))
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    const nextErrors = validate(values)
    setErrors(nextErrors)

    const firstInvalid = fieldOrder.find((field) => nextErrors[field])
    if (firstInvalid) {
      setSaved(null)
      event.currentTarget
        .querySelector<HTMLElement>(`#${firstInvalid}`)
        ?.focus()
      return
    }

    setSaved({
      ...values,
      displayName: values.displayName.trim(),
      email: values.email.trim(),
    })
  }

  return (
    <main className="settings">
      <header className="settings-header">
        <h1>Settings</h1>
        <p>Update how your profile appears and how we contact you.</p>
      </header>

      <form className="settings-form" noValidate onSubmit={handleSubmit}>
        {submitted && errorCount > 0 && (
          <p id="form-error" className="form-banner error" role="alert">
            Fix the highlighted fields before saving.
          </p>
        )}

        {saved && (
          <p className="form-banner success" role="status">
            Settings saved for {saved.displayName} ({saved.email}). Theme is{' '}
            {saved.theme}, and email notifications are{' '}
            {saved.notifications ? 'on' : 'off'}.
          </p>
        )}

        <div className="field">
          <label htmlFor="displayName">
            Display name <span className="req">(required)</span>
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            autoComplete="name"
            value={values.displayName}
            aria-required="true"
            aria-invalid={errors.displayName ? true : undefined}
            aria-describedby={
              errors.displayName ? 'displayName-error' : undefined
            }
            onChange={(event) =>
              updateField('displayName', event.target.value)
            }
          />
          {errors.displayName && (
            <p id="displayName-error" className="field-error">
              {errors.displayName}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="email">
            Email <span className="req">(required)</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            aria-required="true"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            onChange={(event) => updateField('email', event.target.value)}
          />
          {errors.email && (
            <p id="email-error" className="field-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="theme">
            Theme <span className="req">(required)</span>
          </label>
          <select
            id="theme"
            name="theme"
            value={values.theme}
            aria-required="true"
            aria-invalid={errors.theme ? true : undefined}
            aria-describedby={errors.theme ? 'theme-error' : undefined}
            onChange={(event) =>
              updateField('theme', event.target.value as Theme | '')
            }
          >
            <option value="">Select a theme</option>
            <option value="system">Match system</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          {errors.theme && (
            <p id="theme-error" className="field-error">
              {errors.theme}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="bio">Bio</label>
          <textarea
            id="bio"
            name="bio"
            rows={4}
            value={values.bio}
            aria-invalid={errors.bio ? true : undefined}
            aria-describedby={
              errors.bio ? 'bio-count bio-error' : 'bio-count'
            }
            onChange={(event) => updateField('bio', event.target.value)}
          />
          <p
            id="bio-count"
            className={bioOverLimit ? 'field-hint over' : 'field-hint'}
          >
            {values.bio.length}/{BIO_LIMIT}
          </p>
          {errors.bio && (
            <p id="bio-error" className="field-error">
              {errors.bio}
            </p>
          )}
        </div>

        <div className="check">
          <input
            id="notifications"
            name="notifications"
            type="checkbox"
            checked={values.notifications}
            onChange={(event) =>
              updateField('notifications', event.target.checked)
            }
          />
          <label htmlFor="notifications">
            Send me email notifications about account activity
          </label>
        </div>

        <button type="submit" className="save">
          Save settings
        </button>
      </form>
    </main>
  )
}

export default App
