-- ============================================================================
-- Let admins see which users have not confirmed their email.
--
-- auth.users.email_confirmed_at is not readable from the browser, so this
-- SECURITY DEFINER function returns it for every user, to admins only.
-- Admin → Users hides unconfirmed sign-ups from the main list and shows them
-- under a separate "Unconfirmed" tab.
--
-- Run by hand in the Supabase SQL editor.
-- ============================================================================

CREATE OR REPLACE FUNCTION admin_email_confirmations()
RETURNS TABLE (user_id UUID, email_confirmed_at TIMESTAMPTZ)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Only admins can read email confirmation status';
    END IF;

    RETURN QUERY
    SELECT u.id, u.email_confirmed_at
    FROM auth.users u;
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_email_confirmations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_email_confirmations() TO authenticated;
