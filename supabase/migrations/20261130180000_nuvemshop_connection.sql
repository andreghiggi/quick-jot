-- Integração Nuvemshop: conexão da loja e recebimento de avisos.
-- Escrita somente pelas edge functions (chave de serviço).

CREATE TABLE IF NOT EXISTS public.nuvemshop_connections (
  company_id uuid PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  store_id text NOT NULL,
  store_name text,
  status text NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'disconnected', 'suspended')),
  scopes text,
  connected_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Uma loja ativa pertence a uma única empresa.
CREATE UNIQUE INDEX IF NOT EXISTS nuvemshop_connections_active_store
  ON public.nuvemshop_connections (store_id) WHERE status <> 'disconnected';

CREATE TABLE IF NOT EXISTS public.nuvemshop_credentials (
  company_id uuid PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  access_token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.nuvemshop_oauth_states (
  state_hash text PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_by uuid,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- company_id sem FK: o aviso precisa sobreviver à exclusão dos dados.
CREATE TABLE IF NOT EXISTS public.nuvemshop_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  body_hash text NOT NULL UNIQUE,
  store_id text NOT NULL,
  company_id uuid,
  event text NOT NULL,
  resource_id text,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'done', 'ignored', 'error')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

CREATE INDEX IF NOT EXISTS nuvemshop_webhook_events_pending
  ON public.nuvemshop_webhook_events (received_at) WHERE status = 'pending';

ALTER TABLE public.nuvemshop_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nuvemshop_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nuvemshop_oauth_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nuvemshop_webhook_events ENABLE ROW LEVEL SECURITY;

-- Token, states e avisos: nenhum acesso pelo navegador.
REVOKE ALL ON public.nuvemshop_credentials FROM anon, authenticated;
REVOKE ALL ON public.nuvemshop_oauth_states FROM anon, authenticated;
REVOKE ALL ON public.nuvemshop_webhook_events FROM anon, authenticated;
REVOKE ALL ON public.nuvemshop_connections FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.nuvemshop_connections FROM authenticated;
GRANT SELECT ON public.nuvemshop_connections TO authenticated;
GRANT ALL ON public.nuvemshop_connections, public.nuvemshop_credentials,
  public.nuvemshop_oauth_states, public.nuvemshop_webhook_events TO service_role;

DROP POLICY IF EXISTS "Company members view nuvemshop connection" ON public.nuvemshop_connections;
CREATE POLICY "Company members view nuvemshop connection" ON public.nuvemshop_connections
  FOR SELECT TO authenticated USING (
    public.user_belongs_to_company(auth.uid(), company_id)
    OR public.has_role(auth.uid(), 'super_admin'::app_role)
  );

DROP TRIGGER IF EXISTS update_nuvemshop_connections_updated_at ON public.nuvemshop_connections;
CREATE TRIGGER update_nuvemshop_connections_updated_at BEFORE UPDATE ON public.nuvemshop_connections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_nuvemshop_credentials_updated_at ON public.nuvemshop_credentials;
CREATE TRIGGER update_nuvemshop_credentials_updated_at BEFORE UPDATE ON public.nuvemshop_credentials
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
