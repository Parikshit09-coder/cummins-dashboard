import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db('ai_logging'); 

    // Fetch the most recent 48 logs (to map to our 48-point data array)
    const logData = await db
      .collection('cluster_logs')
      .find({})
      .sort({ timestamp: -1, _id: -1 })
      .limit(48)
      .toArray();

    if (logData.length === 0) {
      return NextResponse.json({ success: true, data: [], warning: 'No logs found.' });
    }

    // Return chronological order
    return NextResponse.json({ success: true, data: logData.reverse() });
  } catch (error) {
    console.error('Error fetching metrics logs:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch metrics logs' }, { status: 500 });
  }
}
