-- handle_new_user() only runs as the sign-up trigger. Triggers do not need EXECUTE,
-- so stop it being callable through the public API. Safe to run more than once.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
