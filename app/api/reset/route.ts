import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function POST(req: Request) {
  try {
    const { incidentId } = await req.json();
    if (!incidentId) {
      return NextResponse.json({ success: false, error: 'Incident ID is required' }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db('aiops_tracker');
    
    // Status can be set to 'open' or 'Action Required' or 'Critical' based on default tracking
    const result = await db.collection('issues').updateOne(
      { $or: [{ id: incidentId }, { _id: incidentId }, { incident_id: incidentId }] },
      { 
        $set: { 
          status: 'Action Required', 
        },
        $unset: {
          resolved_at: ""
        }
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ success: false, error: 'Incident not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Incident reset to open.' });
  } catch (error) {
    console.error('Error resetting incident:', error);
    return NextResponse.json({ success: false, error: 'Failed to reset incident' }, { status: 500 });
  }
}
