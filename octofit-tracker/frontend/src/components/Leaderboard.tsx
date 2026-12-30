import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unable to load leaderboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CapabilityCard title="Leaderboard" description="Compare team point totals." loading />;
  if (error) return <CapabilityCard title="Leaderboard" description="Compare team point totals." error={error} />;
  if (leaderboard.length === 0) return <CapabilityCard title="Leaderboard" description="Compare team point totals." empty="No leaderboard scores are available." />;

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        <ol className="list-group list-group-numbered">
          {leaderboard.map((entry) => (
            <li className="list-group-item" key={`${entry.teamName}-${entry.rank}`}>
              {entry.teamName}: {entry.totalPoints} points
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
