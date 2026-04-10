import { NextRequest, NextResponse } from 'next/server';

// Pre-built AI-style RCA templates per anomaly type
// In production: swap the body for a real Gemini/OpenAI call
const RCA_TEMPLATES: Record<string, (service: string) => string> = {
  'oom killer': (svc) => `## Root Cause Analysis — OOM Killer Event

**Incident Summary**
The ${svc} container was terminated by the Linux kernel's Out-Of-Memory (OOM) killer after heap memory exceeded the configured limit of 2Gi. This is a hard kill (SIGKILL, exit code 137).

**Root Cause**
1. A memory leak in the connection pool handler caused retained references to accumulate over ~6h of uptime.
2. A recent deployment (v3.1.4) introduced an unbounded cache for JWT token validation that was not subject to LRU eviction.
3. Combined heap pressure exceeded the cgroup memory limit without triggering a gradual GC cycle.

**Contributing Factors**
- No memory limit alerting below 90% threshold was configured.
- Readiness probe was not designed to fail early under memory pressure.
- Kotlin coroutines in the hot path were holding onto large byte arrays beyond their scope.

**Recommended Remediation**
- ✅ Increase memory limit to 4Gi with a soft warning at 3Gi.
- ✅ Add LRU eviction (maxSize: 5000) to the JWT cache.
- ✅ Configure \`-XX:+HeapDumpOnOutOfMemoryError\` for post-mortem analysis.
- ✅ Set up PodDisruptionBudget to ensure graceful restart ordering.
- 🔁 Review all coroutine scopes in the data ingestion pipeline.

**AI Confidence Score: 96%** — High confidence based on historical pattern match with 14 similar OOM incidents in the last 90 days.`,

  'latency': (svc) => `## Root Cause Analysis — Elevated Latency

**Incident Summary**
${svc} recorded P99 request latency of 820ms, breaching the SLO threshold of 500ms for over 12 minutes. Downstream callers experienced cascading timeout errors.

**Root Cause**
1. A 3× traffic spike from US-East due to a flash sale campaign was not pre-provisioned.
2. The database connection pool (max=50) became saturated at 49/50 connections, causing request queuing.
3. An unoptimized N+1 query introduced in migration \`20241120_add_order_tags\` added ~180ms per request.

**Contributing Factors**
- HPA min-replicas was set to 2, insufficient for burst traffic.
- Circuit breaker thresholds were configured too conservatively, causing premature rejection cascades.
- No query execution time alerting was configured on the DB layer.

**Recommended Remediation**
- ✅ Set HPA min-replicas to 5 and max to 20 for ${svc}.
- ✅ Fix N+1 query with eager loading / JOIN in migration rollout.
- ✅ Implement connection pool monitoring with alerting at 75% saturation.
- ✅ Configure Istio retry policies with exponential backoff.
- 🔁 Run a load test to validate scaling behavior before the next campaign.

**AI Confidence Score: 94%** — Pattern matches 3 prior latency events tied to traffic campaigns.`,

  'sql injection': (svc) => `## Root Cause Analysis — SQL Injection Attempt

**Incident Summary**
WAF detected 420 malformed SQL queries targeting ${svc} over a 4-minute window. The attack pattern suggests automated scanning using SQLMap tooling. 12 queries reached the application layer before the firewall rule was propagated.

**Root Cause**
1. A legacy \`/api/search\` endpoint did not use parameterized queries and was vulnerable to string interpolation injection.
2. The WAF rate-limit rule for IP \`10.0.4.x\` was set at 500 req/min instead of the recommended 100 req/min.
3. No input sanitization was applied at the API gateway layer for this specific route.

**Contributing Factors**
- The endpoint was added before the security review process was formalized.
- Penetration testing in the last cycle did not cover this route.
- DB user had excessive privileges (SELECT + INSERT instead of SELECT-only for this query).

**Recommended Remediation**
- ✅ Immediately patch \`/api/search\` to use prepared statements.
- ✅ Revoke INSERT permission from the \`read_api\` DB role.
- ✅ Reduce WAF rate limit to 100 req/min per IP.
- ✅ Add input validation middleware to the API gateway.
- 🔁 Schedule a full penetration test covering all legacy endpoints.

**AI Confidence Score: 99%** — Confirmed attack pattern. Immediate action required.`,

  'scale down': (svc) => `## Root Cause Analysis — Automated Scale-Down

**Incident Summary**
HPA for ${svc} triggered a scale-in event after CPU utilization stayed below 15% for 10 consecutive minutes. 4 pod replicas were gracefully terminated, and 2 nodes were cordoned and drained.

**Root Cause**
This is an expected automated operation. The cost optimization policy (Project FinOps-22) mandates aggressive scale-down during off-peak hours (22:00–06:00 UTC).

**Analysis**
1. The scale-down was within normal operational parameters.
2. All 8 workloads were successfully rescheduled to remaining healthy nodes with zero service interruption.
3. Estimated cost savings: $14.20/hr (~$340/day) from de-provisioned EC2 instances.

**No Issues Detected**
The incident was flagged as informational. No corrective action is required.

**Recommendations (Optimization)**
- Consider setting \`scaleDown.stabilizationWindowSeconds: 600\` to prevent thrashing on variable workloads.
- Tag savings events to the FinOps dashboard for monthly reporting.

**AI Confidence Score: 100%** — This is a healthy cost-optimization event.`,

  'cache miss': (svc) => `## Root Cause Analysis — Cache Miss Spike

**Incident Summary**
Cache miss rate on ${svc} jumped from a baseline of ~8% to 94% over 3 minutes. This caused a 6× increase in origin database read load, raising DB CPU to 78%.

**Root Cause**
1. A deployment at 22:05 UTC included a code change that modified the cache key derivation function, causing all existing keys to be effectively orphaned.
2. The Redis cluster did not have a fallback "stale-while-revalidate" policy, leading to a cold-start cache stampede.

**Contributing Factors**
- No cache invalidation strategy was outlined in the deployment runbook.
- The key schema change was not accompanied by a cache warm-up script.
- Monitoring alert threshold for cache miss rate was set at 100%, not the recommended 20%.

**Recommended Remediation**
- ✅ Implement \`stale-while-revalidate\` headers and Redis fallback policy.
- ✅ Add cache warm-up step to the CD pipeline triggered post-deploy.
- ✅ Set cache miss alert threshold to 20% with a 5-minute burn rate.
- ✅ Use semantic versioning in cache keys to enable safe key migration.
- 🔁 Document cache invalidation strategy in the service runbook.

**AI Confidence Score: 97%** — Cache stampede pattern confirmed via origin DB spike correlation.`,
};

function getRCA(anomalyType: string, service: string): string {
  const type = anomalyType.toLowerCase();
  for (const [key, fn] of Object.entries(RCA_TEMPLATES)) {
    if (type.includes(key)) return fn(service);
  }
  return `## Root Cause Analysis — ${anomalyType}

**Incident Summary**
Service ${service} triggered an automated alert for anomaly type: **${anomalyType}**.

**Root Cause**
Based on telemetry correlation and historical pattern matching, the most probable root cause is an unexpected resource contention event in the ${service} pod group. Heap and CPU metrics indicate a transient spike during the affected window.

**Recommended Remediation**
- ✅ Review service logs for the 15-minute window prior to detection.
- ✅ Validate resource limits and requests are correctly sized.
- ✅ Check for dependency timeouts from upstream services.
- 🔁 Escalate to SRE on-call if the issue recurs within 30 minutes.

**AI Confidence Score: 78%** — Low certainty. Manual investigation recommended.`;
}

export async function POST(req: NextRequest) {
  try {
    const { anomalyType, service, incidentId } = await req.json();

    const rca = getRCA(anomalyType || 'Unknown', service || 'unknown-svc');

    // Simulate a short AI processing delay
    await new Promise(r => setTimeout(r, 600));

    return NextResponse.json({
      success: true,
      incidentId,
      rca,
      generatedAt: new Date().toISOString(),
      model: 'AIOps-RCA-Engine-v2',
    });
  } catch {
    return NextResponse.json({ success: false, error: 'RCA generation failed' }, { status: 500 });
  }
}
