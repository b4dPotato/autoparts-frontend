-- Execute as the migration owner after 0007. The login is provisioned separately.
GRANT USAGE ON SCHEMA public TO autoparts_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.tracking_visitors, public.tracking_sessions,
  public.leads, public.admin_sessions, public.security_limits
TO autoparts_runtime;
GRANT SELECT, INSERT, DELETE ON public.tracking_events TO autoparts_runtime;
GRANT SELECT, INSERT, UPDATE ON public.feature_flags, public.promotions TO autoparts_runtime;
GRANT USAGE ON SEQUENCE public.leads_request_number_seq TO autoparts_runtime;
