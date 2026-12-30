import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; mascot?: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unable to load teams'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CapabilityCard title="Teams" description="Manage teams and members." loading />;
  if (error) return <CapabilityCard title="Teams" description="Manage teams and members." error={error} />;
  if (teams.length === 0) return <CapabilityCard title="Teams" description="Manage teams and members." empty="No teams have been created." />;

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        <ul className="list-group">
          {teams.map((team, index) => (
            <li className="list-group-item" key={`${team.name}-${index}`}>{team.name}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
