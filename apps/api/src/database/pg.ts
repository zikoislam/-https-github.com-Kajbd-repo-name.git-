/**
 * PostgreSQL + PostGIS & Socket.io Bridge
 * Uses DATABASE_URL when configured; falls back gracefully in local/test mode.
 */
export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("password@localhost"));
}

export function getPostGisRadiusQuery(): string {
  return `
    SELECT user_id, base_rate, rating_avg, total_jobs_done
    FROM worker_profiles
    WHERE verification_status = 'approved'
      AND is_online = true
      AND ST_DWithin(location, ST_MakePoint($1, $2)::geography, $3)
    ORDER BY rating_avg DESC
    LIMIT 20;
  `;
}
