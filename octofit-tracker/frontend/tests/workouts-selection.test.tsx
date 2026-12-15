import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.js';

describe('Workout suggestion user selection', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('loads suggestions from the selected seeded user endpoint', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/workouts/suggestions/hubot%40example.com')) {
        return new Response(JSON.stringify({ suggestions: [{ title: 'Strength Circuit' }] }), { status: 200 });
      }
      if (url.includes('/api/workouts/suggestions/mona%40example.com')) {
        return new Response(JSON.stringify({ suggestions: [{ title: 'Intervals' }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 });
    }));

    render(<MemoryRouter initialEntries={['/workouts']}><App /></MemoryRouter>);
    const userSelector = screen.getByRole('combobox', { name: /suggestions for/i });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/workouts\/suggestions\/mona(%40|@)example\.com$/));
    });
    await waitFor(() => expect(screen.getByText('Intervals')).toBeTruthy());

    fireEvent.change(userSelector, { target: { value: 'hubot@example.com' } });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/workouts\/suggestions\/hubot(%40|@)example\.com$/));
      expect(screen.getByText('Strength Circuit')).toBeTruthy();
    });
  });
});
