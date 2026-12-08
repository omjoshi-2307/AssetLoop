-- Restrict direct invocation of the SECURITY DEFINER event-trigger helper.
-- The PostgreSQL event trigger continues to invoke this function on DDL completion.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
