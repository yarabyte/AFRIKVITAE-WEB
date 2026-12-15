-- Admin list filters / sort (W13)
CREATE INDEX IF NOT EXISTS "user_role_status_createdAt_idx" ON "user"("role", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "user_status_createdAt_idx" ON "user"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "CandidateProfile_moderationStatus_completeness_createdAt_idx"
  ON "CandidateProfile"("moderationStatus", "completeness", "createdAt");
