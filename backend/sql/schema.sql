CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    owner_auth_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone_number TEXT NOT NULL UNIQUE,
    email TEXT UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('landlord', 'tenant', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS properties (
    property_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    landlord_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    unit_number TEXT NOT NULL,
    monthly_rent_pkr NUMERIC(12, 2) NOT NULL CHECK (monthly_rent_pkr >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tickets (
    ticket_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    property_id BIGINT REFERENCES properties(property_id) ON DELETE SET NULL,
    tenant_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT 'General',
    urgency_level TEXT NOT NULL DEFAULT 'Medium'
        CHECK (urgency_level IN ('Low', 'Medium', 'High', 'Critical')),
    raw_text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Open'
        CHECK (status IN ('Open', 'In Progress', 'Resolved', 'Closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contractor_quotes (
    quote_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(ticket_id) ON DELETE CASCADE,
    contractor_name TEXT NOT NULL,
    quoted_amount_pkr NUMERIC(12, 2) NOT NULL CHECK (quoted_amount_pkr >= 0),
    market_benchmark_pkr NUMERIC(12, 2) CHECK (market_benchmark_pkr >= 0),
    variance_percent NUMERIC(8, 2),
    is_overcharged_alert BOOLEAN NOT NULL DEFAULT FALSE,
    ai_justification TEXT,
    approval_status TEXT NOT NULL DEFAULT 'Pending'
        CHECK (approval_status IN ('Pending', 'Approved', 'Rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_baselines (
    baseline_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    property_id BIGINT NOT NULL REFERENCES properties(property_id) ON DELETE CASCADE,
    inspection_type TEXT NOT NULL CHECK (inspection_type IN ('move_in', 'move_out', 'periodic')),
    image_url TEXT NOT NULL,
    embedding VECTOR(512),
    similarity_score NUMERIC(5, 4) CHECK (similarity_score >= 0 AND similarity_score <= 1),
    damage_flag BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rent_records (
    rent_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    property_id BIGINT NOT NULL REFERENCES properties(property_id) ON DELETE CASCADE,
    billing_month TEXT NOT NULL,
    tenant_name TEXT NOT NULL,
    amount_pkr NUMERIC(12, 2) NOT NULL CHECK (amount_pkr >= 0),
    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PAID', 'UNPAID', 'PENDING')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS users_auth_user_id_idx ON users (auth_user_id);
CREATE INDEX IF NOT EXISTS users_owner_auth_id_idx ON users (owner_auth_id);
CREATE INDEX IF NOT EXISTS properties_landlord_id_idx ON properties (landlord_id);
CREATE INDEX IF NOT EXISTS tickets_property_id_idx ON tickets (property_id);
CREATE INDEX IF NOT EXISTS tickets_tenant_id_idx ON tickets (tenant_id);
CREATE INDEX IF NOT EXISTS tickets_status_idx ON tickets (status);
CREATE INDEX IF NOT EXISTS contractor_quotes_ticket_id_idx ON contractor_quotes (ticket_id);
CREATE INDEX IF NOT EXISTS contractor_quotes_approval_status_idx ON contractor_quotes (approval_status);
CREATE INDEX IF NOT EXISTS room_baselines_property_id_idx ON room_baselines (property_id);
CREATE INDEX IF NOT EXISTS rent_records_property_id_idx ON rent_records (property_id);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE contractor_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE rent_records ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.users,
  public.properties,
  public.tickets,
  public.contractor_quotes,
  public.room_baselines,
  public.rent_records
TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

DROP POLICY IF EXISTS "users_select_own" ON public.users;
DROP POLICY IF EXISTS "users_insert_own" ON public.users;
DROP POLICY IF EXISTS "users_update_own" ON public.users;
DROP POLICY IF EXISTS "users_delete_own" ON public.users;

CREATE POLICY "users_select_own" ON public.users
  FOR SELECT TO authenticated
  USING (auth_user_id = (SELECT auth.uid()) OR owner_auth_id = (SELECT auth.uid()));

CREATE POLICY "users_insert_own" ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (
    (auth_user_id = (SELECT auth.uid()) AND owner_auth_id IS NULL AND role = 'landlord')
    OR (owner_auth_id = (SELECT auth.uid()) AND auth_user_id IS NULL AND role = 'tenant')
  );

CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE TO authenticated
  USING (auth_user_id = (SELECT auth.uid()) OR owner_auth_id = (SELECT auth.uid()))
  WITH CHECK (
    (auth_user_id = (SELECT auth.uid()) AND owner_auth_id IS NULL AND role = 'landlord')
    OR (owner_auth_id = (SELECT auth.uid()) AND auth_user_id IS NULL AND role = 'tenant')
  );

CREATE POLICY "users_delete_own" ON public.users
  FOR DELETE TO authenticated
  USING (owner_auth_id = (SELECT auth.uid()) AND role = 'tenant');

DROP POLICY IF EXISTS "properties_all_landlord" ON public.properties;
CREATE POLICY "properties_all_landlord" ON public.properties
  FOR ALL TO authenticated
  USING (
    landlord_id IN (SELECT u.user_id FROM public.users u WHERE u.auth_user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    landlord_id IN (SELECT u.user_id FROM public.users u WHERE u.auth_user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "tickets_all_landlord" ON public.tickets;
CREATE POLICY "tickets_all_landlord" ON public.tickets
  FOR ALL TO authenticated
  USING (
    property_id IN (
      SELECT p.property_id
      FROM public.properties p
      JOIN public.users u ON u.user_id = p.landlord_id
      WHERE u.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    property_id IN (
      SELECT p.property_id
      FROM public.properties p
      JOIN public.users u ON u.user_id = p.landlord_id
      WHERE u.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "quotes_all_landlord" ON public.contractor_quotes;
CREATE POLICY "quotes_all_landlord" ON public.contractor_quotes
  FOR ALL TO authenticated
  USING (
    ticket_id IN (
      SELECT t.ticket_id
      FROM public.tickets t
      JOIN public.properties p ON p.property_id = t.property_id
      JOIN public.users u ON u.user_id = p.landlord_id
      WHERE u.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    ticket_id IN (
      SELECT t.ticket_id
      FROM public.tickets t
      JOIN public.properties p ON p.property_id = t.property_id
      JOIN public.users u ON u.user_id = p.landlord_id
      WHERE u.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "baselines_all_landlord" ON public.room_baselines;
CREATE POLICY "baselines_all_landlord" ON public.room_baselines
  FOR ALL TO authenticated
  USING (
    property_id IN (
      SELECT p.property_id
      FROM public.properties p
      JOIN public.users u ON u.user_id = p.landlord_id
      WHERE u.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    property_id IN (
      SELECT p.property_id
      FROM public.properties p
      JOIN public.users u ON u.user_id = p.landlord_id
      WHERE u.auth_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "rent_all_landlord" ON public.rent_records;
CREATE POLICY "rent_all_landlord" ON public.rent_records
  FOR ALL TO authenticated
  USING (
    property_id IN (
      SELECT p.property_id
      FROM public.properties p
      JOIN public.users u ON u.user_id = p.landlord_id
      WHERE u.auth_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    property_id IN (
      SELECT p.property_id
      FROM public.properties p
      JOIN public.users u ON u.user_id = p.landlord_id
      WHERE u.auth_user_id = (SELECT auth.uid())
    )
  );
