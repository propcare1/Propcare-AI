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
