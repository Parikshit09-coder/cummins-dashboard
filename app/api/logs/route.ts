import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db('ai_logging');
    
    // Fetch the most recent 5 cluster_logs
    const recentLogs = await db
      .collection('cluster_logs')
      .find({})
      .sort({ timestamp: -1, _id: -1 })
      .limit(5)
      .toArray();

    // Map and flat the standard logs
    const logEntries: any[] = [];

    recentLogs.forEach((cl) => {
      const timeStr = cl.timestamp || new Date().toISOString();
      
      if (cl.backendLogs && Array.isArray(cl.backendLogs)) {
        cl.backendLogs.forEach((msg: string) => {
          let level = 'INFO';
          let borderClass = 'border-primary text-primary';
          const msgLower = msg.toLowerCase();
          if (msgLower.includes('error') || msgLower.includes('fail') || msgLower.includes('refuse')) {
            level = 'ERROR';
          } else if (msgLower.includes('warn') || msgLower.includes('high')) {
            level = 'WARN';
          } else if (msgLower.includes('injected') || msgLower.includes('debug')) {
            level = 'DEBUG';
          }
          
          logEntries.push({
            time: timeStr.replace('T', ' ').slice(0, 19), 
            level, 
            service: 'backend-svc', 
            message: msg 
          });
        });
      }

      if (cl.frontendLogs && Array.isArray(cl.frontendLogs)) {
        cl.frontendLogs.forEach((msg: string) => {
          let level = 'INFO';
          const msgLower = msg.toLowerCase();
          if (msgLower.includes('error') || msgLower.includes('fail')) level = 'ERROR';
          else if (msgLower.includes('warn')) level = 'WARN';
          
          logEntries.push({
            time: timeStr.replace('T', ' ').slice(0, 19), 
            level, 
            service: 'frontend-svc', 
            message: msg 
          });
        });
      }
    });

    return NextResponse.json({ success: true, data: logEntries });
  } catch (error) {
    console.error('Error fetching general logs:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch logs' }, { status: 500 });
  }
}
