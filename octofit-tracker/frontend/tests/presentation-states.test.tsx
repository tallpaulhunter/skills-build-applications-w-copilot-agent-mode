import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.js';

const successfulResponses = [
  { route: '/activities', response: { activities: [{ type: 'run', minutes: 30, points: 30 }] }, status: /activities loaded successfully/i },
  { route: '/teams', response: { teams: [{ name: 'Octocats', members: [] }] }, status: /teams loaded successfully/i },
  { route: '/leaderboard', response: { leaderboard: [{ teamName: 'Octocats', totalPoints: 90, rank: 1 }] }, status: /leaderboard loaded successfully/i },
  { route: '/workouts', response: { suggestions: [{ title: 'Intervals' }] }, status: /workout suggestions loaded successfully/i },
];

describe('Capability success states', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/activities')) return new Response(JSON.stringify(successfulResponses[0].response), { status: 200 });
      if (url.includes('/api/teams')) return new Response(JSON.stringify(successfulResponses[1].response), { status: 200 });
      if (url.includes('/api/leaderboard')) return new Response(JSON.stringify(successfulResponses[2].response), { status: 200 });
      if (url.includes('/api/workouts/suggestions/')) return new Response(JSON.stringify(successfulResponses[3].response), { status: 200 });
      return new Response(JSON.stringify({ message: 'Not found' }), { status: 404 });
    }));
  });

  it.each(successfulResponses)('announces success for $route', async ({ route, status }) => {
    render(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>);
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(status));
  });
});
