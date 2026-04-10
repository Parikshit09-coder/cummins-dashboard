import clientPromise from '@/lib/mongodb';

// Add components or just write the raw HTML translated to JSX
// I will create DashboardClient component to handle interaction.
import DashboardClient from '@/components/DashboardClient';

export default async function DashboardPage() {
  let issues = [];
  try {
    const client = await clientPromise;
    const db = client.db('aiops_tracker');
    // Fetch latest issues
    const data = await db.collection('issues').find({}).limit(50).toArray();
    issues = JSON.parse(JSON.stringify(data)); // serialize for client component
  } catch (err) {
    console.error('Failed to load issues', err);
  }

  return <DashboardClient initialIssues={issues} />;
}
