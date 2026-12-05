/**
 * File de diffusion ciblée W06.
 * Décision : pas de table JobQueue en V1 — fire-and-forget à la publication.
 * Ce job reste un no-op idempotent pour la crontab, prêt pour une future file.
 */
export async function processJobQueue(): Promise<{ processed: number }> {
  return { processed: 0 };
}
