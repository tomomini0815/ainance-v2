CREATE TABLE IF NOT EXISTS public.account_login_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    signed_in_at timestamptz NOT NULL DEFAULT now(),
    user_agent text,
    device_type text NOT NULL DEFAULT 'unknown'
);

CREATE INDEX IF NOT EXISTS account_login_history_user_date_idx
    ON public.account_login_history (user_id, signed_in_at DESC);

ALTER TABLE public.account_login_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own login history" ON public.account_login_history;
CREATE POLICY "Users can view their own login history"
    ON public.account_login_history FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add their own login history" ON public.account_login_history;
CREATE POLICY "Users can add their own login history"
    ON public.account_login_history FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
