import { useState, type FormEvent } from 'react';

interface FormErrors {
  displayName?: string;
  handle?: string;
  bio?: string;
}

export function ProfileSettingsForm() {
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [readReceipts, setReadReceipts] = useState(true);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);

  const validate = (values = { displayName, handle, bio }): FormErrors => {
    const errors: FormErrors = {};
    const trimmedName = values.displayName.trim();
    if (trimmedName.length < 3) {
      errors.displayName = 'Display name must be at least 3 characters';
    } else if (trimmedName.length > 30) {
      errors.displayName = 'Display name must be 30 characters or less';
    }

    if (values.handle.length < 3 || values.handle.length > 20 || !/^[a-z0-9_]+$/.test(values.handle)) {
      errors.handle = 'Handle can only contain lowercase letters, numbers, and underscores';
    }

    if (values.bio.length > 160) {
      errors.bio = 'Bio must be 160 characters or less';
    }

    return errors;
  };

  const errors = validate();
  const isValid = Object.keys(errors).length === 0;

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched({ displayName: true, handle: true, bio: true });
    if (!isValid) return;

    setIsSubmitting(true);
    setSaved(true);
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} noValidate style={{ maxWidth: 420, margin: '2rem auto', textAlign: 'left' }}>
      <h2>Profile Settings</h2>

      {saved && (
        <div role="status" style={{ padding: '0.75rem', marginBottom: '1rem', background: '#e6f4ea', color: '#137333' }}>
          Preferences saved
        </div>
      )}

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="displayName">Display Name</label>
        <input
          id="displayName"
          type="text"
          value={displayName}
          onChange={(e) => { setDisplayName(e.target.value); setSaved(false); }}
          onBlur={() => handleBlur('displayName')}
          aria-invalid={Boolean(touched.displayName && errors.displayName)}
          aria-describedby={touched.displayName && errors.displayName ? 'displayName-error' : undefined}
          style={{ display: 'block', width: '100%', padding: '0.5rem' }}
        />
        {touched.displayName && errors.displayName && (
          <p id="displayName-error" style={{ color: '#c5221f', fontSize: '0.875rem' }}>{errors.displayName}</p>
        )}
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="handle">Handle / Username</label>
        <input
          id="handle"
          type="text"
          value={handle}
          onChange={(e) => { setHandle(e.target.value); setSaved(false); }}
          onBlur={() => handleBlur('handle')}
          aria-invalid={Boolean(touched.handle && errors.handle)}
          aria-describedby={touched.handle && errors.handle ? 'handle-error' : undefined}
          style={{ display: 'block', width: '100%', padding: '0.5rem' }}
        />
        {touched.handle && errors.handle && (
          <p id="handle-error" style={{ color: '#c5221f', fontSize: '0.875rem' }}>{errors.handle}</p>
        )}
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="bio">Bio</label>
        <textarea
          id="bio"
          maxLength={160}
          value={bio}
          onChange={(e) => { setBio(e.target.value); setSaved(false); }}
          onBlur={() => handleBlur('bio')}
          aria-invalid={Boolean(touched.bio && errors.bio)}
          aria-describedby="bio-counter"
          style={{ display: 'block', width: '100%', padding: '0.5rem' }}
        />
        <small id="bio-counter">{bio.length}/160 characters</small>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label>
          <input
            type="checkbox"
            checked={readReceipts}
            onChange={(e) => { setReadReceipts(e.target.checked); setSaved(false); }}
          />{' '}
          Read Receipts
        </label>
      </div>

      <button type="submit" disabled={!isValid || isSubmitting}>
        Save Preferences
      </button>
    </form>
  );
}
