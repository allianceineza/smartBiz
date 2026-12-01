import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import i18n from '../i18n';

function mockFetch(handler: (url: string, init?: RequestInit) => [number, unknown]) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const [status, body] = handler(url, init);
      return new Response(status === 204 ? null : JSON.stringify(body), { status });
    }),
  );
}

beforeEach(async () => {
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
  await i18n.changeLanguage('en');
});

describe('login page', () => {
  it('redirects a logged-out user to the login page', async () => {
    mockFetch(() => [401, { error: { code: 'AUTH_REQUIRED' } }]);
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Log in to your shop' })).toBeInTheDocument();
  });

  it('switches the interface to Kinyarwanda', async () => {
    mockFetch(() => [401, { error: { code: 'AUTH_REQUIRED' } }]);
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Ikinyarwanda' }));
    expect(
      await screen.findByRole('heading', { name: 'Injira mu iduka ryawe' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Ijambobanga/)).toBeInTheDocument();
  });

  it('shows a translated error for wrong credentials', async () => {
    mockFetch((url) =>
      url.endsWith('/auth/login')
        ? [401, { error: { code: 'INVALID_CREDENTIALS' } }]
        : [401, { error: { code: 'AUTH_REQUIRED' } }],
    );
    render(<App />);
    await userEvent.type(await screen.findByLabelText(/Email or phone/), 'a@b.test');
    await userEvent.type(screen.getByLabelText(/^Password/), 'wrong-pass');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Incorrect email/phone or password.',
    );
  });

  it('logs in and opens the dashboard in the saved language', async () => {
    const profile = {
      user: { id: 1, fullName: 'Uwase', email: 'u@x.test', phone: null, preferredLanguage: 'rw' },
      businesses: [{ id: 1, name: 'Fictional Shop', role: 'SALES', permissions: ['sales.create'] }],
    };
    mockFetch((url) =>
      url.endsWith('/auth/login') ? [200, profile] : [401, { error: { code: 'AUTH_REQUIRED' } }],
    );
    render(<App />);
    await userEvent.type(await screen.findByLabelText(/Email or phone/), 'u@x.test');
    await userEvent.type(screen.getByLabelText(/^Password/), 'Secret#123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(
      await screen.findByRole('heading', { name: 'Murakaza neza, Uwase' }),
    ).toBeInTheDocument();
    // A sales employee does not see owner-only navigation.
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Abakozi' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('link', { name: 'Kugurisha' })).toBeInTheDocument();
  });
});
