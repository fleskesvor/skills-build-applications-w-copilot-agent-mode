import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unable to load activities'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CapabilityCard title="Activities" description="Track student activity minutes and points." loading />;
  if (error) return <CapabilityCard title="Activities" description="Track student activity minutes and points." error={error} />;
  if (activities.length === 0) return <CapabilityCard title="Activities" description="Track student activity minutes and points." empty="No activities have been recorded." />;

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        <ul className="list-group">
          {activities.map((activity, index) => (
            <li className="list-group-item" key={`${activity.type}-${index}`}>
              {activity.type} - {activity.minutes} minutes - {activity.points} points
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
