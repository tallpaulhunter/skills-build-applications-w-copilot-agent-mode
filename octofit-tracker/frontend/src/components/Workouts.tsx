import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; focus?: string; reason?: string };

const seededUsers = [
  { name: 'Mona', email: 'mona@example.com' },
  { name: 'Hubot', email: 'hubot@example.com' },
];

export default function Workouts() {
  const [userEmail, setUserEmail] = useState(seededUsers[0].email);
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setSuggestions([]);

    const email = encodeURIComponent(userEmail);
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${email}`)
      .then((data) => {
        if (active) setSuggestions(data.suggestions);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Unknown error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userEmail]);

  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loading={loading}
      error={error}
      empty={suggestions.length === 0}
      emptyText="No workout suggestions yet."
      controls={
        <label className="form-label">
          Suggestions for
          <select
            className="form-select mb-3"
            aria-label="Suggestions for"
            value={userEmail}
            onChange={(event) => setUserEmail(event.target.value)}
          >
            {seededUsers.map((user) => (
              <option key={user.email} value={user.email}>{user.name}</option>
            ))}
          </select>
        </label>
      }
    >
      <p role="status">Workout suggestions loaded successfully.</p>
      <ul className="list-group">
        {suggestions.map((workout, index) => (
          <li className="list-group-item" key={index}>
            {workout.title}{workout.reason ? ` — ${workout.reason}` : ''}
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
