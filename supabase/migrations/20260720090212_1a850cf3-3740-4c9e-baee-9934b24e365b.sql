
CREATE TABLE public.rate_limits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ip TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  count INTEGER NOT NULL DEFAULT 0,
  blocked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(ip, endpoint)
);
CREATE INDEX rate_limits_blocked_until_idx ON public.rate_limits(blocked_until);

GRANT ALL ON public.rate_limits TO service_role;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
-- No policies: only service_role (bypasses RLS) can access.

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  _ip TEXT,
  _endpoint TEXT,
  _max_hits INTEGER,
  _window_secs INTEGER,
  _block_secs INTEGER
) RETURNS TABLE(allowed BOOLEAN, retry_after INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  row public.rate_limits;
  now_ts TIMESTAMPTZ := now();
BEGIN
  INSERT INTO public.rate_limits (ip, endpoint, window_start, count)
  VALUES (_ip, _endpoint, now_ts, 1)
  ON CONFLICT (ip, endpoint) DO UPDATE
    SET
      window_start = CASE
        WHEN public.rate_limits.window_start < now_ts - make_interval(secs => _window_secs)
        THEN now_ts
        ELSE public.rate_limits.window_start
      END,
      count = CASE
        WHEN public.rate_limits.window_start < now_ts - make_interval(secs => _window_secs)
        THEN 1
        ELSE public.rate_limits.count + 1
      END,
      updated_at = now_ts
  RETURNING * INTO row;

  IF row.blocked_until IS NOT NULL AND row.blocked_until > now_ts THEN
    RETURN QUERY SELECT FALSE, EXTRACT(EPOCH FROM (row.blocked_until - now_ts))::INTEGER;
    RETURN;
  END IF;

  IF row.count > _max_hits THEN
    UPDATE public.rate_limits
      SET blocked_until = now_ts + make_interval(secs => _block_secs)
      WHERE id = row.id;
    RETURN QUERY SELECT FALSE, _block_secs;
    RETURN;
  END IF;

  RETURN QUERY SELECT TRUE, 0;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, TEXT, INTEGER, INTEGER, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, TEXT, INTEGER, INTEGER, INTEGER) TO service_role;
