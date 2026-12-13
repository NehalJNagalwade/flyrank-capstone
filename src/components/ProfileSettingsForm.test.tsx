import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, afterEach } from 'vitest';
import { ProfileSettingsForm } from './ProfileSettingsForm';

afterEach(cleanup);

describe('ProfileSettingsForm', () => {
  it('renders accessible labels and disables submit initially', () => {
    render(<ProfileSettingsForm />);
    expect(screen.getByLabelText(/display name/i)).toBeTruthy();
    expect(screen.getByLabelText(/handle/i)).toBeTruthy();
    expect(screen.getByLabelText(/bio/i)).toBeTruthy();
    expect(screen.getByLabelText(/read receipts/i)).toBeTruthy();
    expect((screen.getByRole('button', { name: /save preferences/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows inline validation errors on blur for invalid inputs', async () => {
    const user = userEvent.setup();
    render(<ProfileSettingsForm />);

    const nameInput = screen.getByLabelText(/display name/i);
    await user.type(nameInput, 'Ne');
    await user.tab();
    expect(screen.getByText('Display name must be at least 3 characters')).toBeTruthy();
    expect(nameInput.getAttribute('aria-invalid')).toBe('true');

    const handleInput = screen.getByLabelText(/handle/i);
    await user.type(handleInput, 'Nehal 123');
    await user.tab();
    expect(screen.getByText('Handle can only contain lowercase letters, numbers, and underscores')).toBeTruthy();
  });

  it('tracks bio character count and submits valid data', async () => {
    const user = userEvent.setup();
    render(<ProfileSettingsForm />);

    await user.type(screen.getByLabelText(/display name/i), 'Nehal');
    await user.type(screen.getByLabelText(/handle/i), 'nehal_dev');
    await user.type(screen.getByLabelText(/bio/i), 'Building Itedium');

    expect(screen.getByText('16/160 characters')).toBeTruthy();

    const submitBtn = screen.getByRole('button', { name: /save preferences/i });
    await user.click(submitBtn);

    expect(screen.getByRole('status').textContent).toBe('Preferences saved');
  });
});
