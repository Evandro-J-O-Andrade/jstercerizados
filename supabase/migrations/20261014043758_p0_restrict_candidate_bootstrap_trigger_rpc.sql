
-- Candidate identity bootstrap is invoked by auth.users trigger only, not as a client RPC.
REVOKE EXECUTE ON FUNCTION public.bootstrap_candidate_from_auth_user()
  FROM PUBLIC, anon, authenticated;
