import { supabase } from '@/lib/supabase'

async function getSafeProfilePhone(authUser) {
  const fromMeta = authUser.user_metadata?.phone_number?.trim()
  if (fromMeta) return fromMeta
  return `+92-${authUser.id.slice(0, 8)}`
}

export async function ensureLandlordProfile(authUser) {
  if (!supabase || !authUser) return null

  const { data: existing, error: selectErr } = await supabase
    .from('users')
    .select('*')
    .eq('auth_user_id', authUser.id)
    .maybeSingle()

  if (selectErr) throw selectErr
  if (existing) return existing

  const fullName =
    authUser.user_metadata?.full_name?.trim() ||
    authUser.email?.split('@')[0] ||
    'Landlord Account'

  const primaryPhone = await getSafeProfilePhone(authUser)

  const { data: created, error: insertErr } = await supabase
    .from('users')
    .insert({
      auth_user_id: authUser.id,
      full_name: fullName,
      phone_number: primaryPhone,
      email: authUser.email,
      role: 'landlord',
    })
    .select()
    .single()

  if (!insertErr) return created

  if (insertErr.code === '23505') {
    const fallbackPhone = `+92-${authUser.id.slice(0, 10)}`
    const { data: retryRow, error: retryErr } = await supabase
      .from('users')
      .insert({
        auth_user_id: authUser.id,
        full_name: fullName,
        phone_number: fallbackPhone,
        email: authUser.email,
        role: 'landlord',
      })
      .select()
      .single()

    if (retryErr) throw retryErr
    return retryRow
  }

  throw insertErr
}

export async function fetchDashboardSnapshot(authUser) {
  const profile = await ensureLandlordProfile(authUser)
  if (!profile) {
    return {
      profile: null,
      properties: [],
      tickets: [],
      quotes: [],
      baselines: [],
      rentRecords: [],
      tenants: [],
    }
  }

  const [propsRes, ticketsRes, quotesRes, baselinesRes, rentRes, tenantsRes] =
    await Promise.all([
      supabase
        .from('properties')
        .select('*')
        .eq('landlord_id', profile.user_id)
        .order('property_id', { ascending: false }),
      supabase
        .from('tickets')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('contractor_quotes')
        .select('*')
        .order('quote_id', { ascending: false }),
      supabase
        .from('room_baselines')
        .select('*')
        .order('baseline_id', { ascending: false }),
      supabase
        .from('rent_records')
        .select('*')
        .order('rent_id', { ascending: false }),
      supabase
        .from('users')
        .select('*')
        .eq('owner_auth_id', authUser.id)
        .eq('role', 'tenant')
        .order('user_id', { ascending: true }),
    ])

  if (propsRes.error) throw propsRes.error
  if (ticketsRes.error) throw ticketsRes.error
  if (quotesRes.error) throw quotesRes.error
  if (baselinesRes.error) throw baselinesRes.error
  if (rentRes.error) throw rentRes.error
  if (tenantsRes.error) throw tenantsRes.error

  return {
    profile,
    properties: propsRes.data || [],
    tickets: ticketsRes.data || [],
    quotes: quotesRes.data || [],
    baselines: baselinesRes.data || [],
    rentRecords: rentRes.data || [],
    tenants: tenantsRes.data || [],
  }
}

export async function createProperty(payload, landlordId) {
  const { data, error } = await supabase
    .from('properties')
    .insert({
      landlord_id: landlordId,
      title: payload.title,
      unit_number: payload.unit_number,
      city: payload.city,
      address: payload.address,
      monthly_rent_pkr: payload.monthly_rent_pkr,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function createTicket(payload, authUser, fallbackUserId) {
  let tenantId = payload.tenant_id

  if (!tenantId && payload.tenant_name) {
    const suffix = String(Date.now()).slice(-6)
    const { data: tenantRow, error: tenantErr } = await supabase
      .from('users')
      .insert({
        owner_auth_id: authUser.id,
        full_name: payload.tenant_name.trim(),
        phone_number: payload.tenant_phone?.trim() || `+92-300-${suffix}`,
        role: 'tenant',
      })
      .select()
      .single()

    if (tenantErr) throw tenantErr
    tenantId = tenantRow.user_id
  }

  const { data, error } = await supabase
    .from('tickets')
    .insert({
      property_id: Number(payload.property_id),
      tenant_id: Number(tenantId || fallbackUserId),
      category: payload.category,
      urgency_level: payload.urgency_level,
      raw_text: payload.raw_text,
      status: 'Open',
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateTicketStatus(ticketId, status) {
  const { data, error } = await supabase
    .from('tickets')
    .update({ status })
    .eq('ticket_id', ticketId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function createQuote(payload) {
  const quoted = Number(payload.quoted_amount_pkr)
  const benchmark = Number(payload.market_benchmark_pkr)
  const variance =
    benchmark > 0 ? Number((((quoted - benchmark) / benchmark) * 100).toFixed(2)) : 0
  const isOvercharged = variance > 20

  const { data, error } = await supabase
    .from('contractor_quotes')
    .insert({
      ticket_id: Number(payload.ticket_id),
      contractor_name: payload.contractor_name.trim(),
      quoted_amount_pkr: quoted,
      market_benchmark_pkr: benchmark,
      variance_percent: variance,
      is_overcharged_alert: isOvercharged,
      ai_justification:
        payload.ai_justification?.trim() ||
        (isOvercharged
          ? `Quoted PKR ${quoted.toLocaleString('en-PK')} exceeds local benchmark PKR ${benchmark.toLocaleString('en-PK')} by ${variance.toFixed(0)}%.`
          : `Quoted amount stays within 20% of local hardware and labor market benchmark.`),
      approval_status: 'Pending',
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function decideQuote(quoteId, decision) {
  const { data, error } = await supabase
    .from('contractor_quotes')
    .update({ approval_status: decision })
    .eq('quote_id', quoteId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateRentStatus(rentId, status) {
  const { data, error } = await supabase
    .from('rent_records')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('rent_id', rentId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function createRentRecord(payload) {
  const { data, error } = await supabase
    .from('rent_records')
    .insert({
      property_id: Number(payload.property_id),
      billing_month: payload.billing_month,
      tenant_name: payload.tenant_name.trim(),
      amount_pkr: Number(payload.amount_pkr),
      status: payload.status || 'PENDING',
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function seedDemoPortfolio(authUser, profile) {
  const suffix = authUser.id.slice(0, 6)

  const { data: tenants, error: tenantsErr } = await supabase
    .from('users')
    .insert([
      {
        owner_auth_id: authUser.id,
        full_name: 'Bilal Ahmed',
        phone_number: `+92-301-${suffix}1`,
        role: 'tenant',
      },
      {
        owner_auth_id: authUser.id,
        full_name: 'Usman Tariq',
        phone_number: `+92-302-${suffix}2`,
        role: 'tenant',
      },
    ])
    .select()

  if (tenantsErr) throw tenantsErr

  const { data: props, error: propsErr } = await supabase
    .from('properties')
    .insert([
      {
        landlord_id: profile.user_id,
        title: 'Chenab Colony Portion',
        unit_number: 'Upper Floor',
        city: 'Gujrat',
        address: 'Street 4, Chenab Colony, Gujrat',
        monthly_rent_pkr: 45000,
      },
      {
        landlord_id: profile.user_id,
        title: 'GT Road Commercial Plaza',
        unit_number: 'Shop 02',
        city: 'Wazirabad',
        address: 'Main GT Road, Wazirabad',
        monthly_rent_pkr: 38000,
      },
      {
        landlord_id: profile.user_id,
        title: 'Model Town Residency',
        unit_number: 'Unit 3A',
        city: 'Lahore',
        address: 'Block C, Model Town, Lahore',
        monthly_rent_pkr: 72000,
      },
    ])
    .select()

  if (propsErr) throw propsErr

  const tenantA = tenants[0].user_id
  const tenantB = tenants[1].user_id

  const { data: ticketRows, error: ticketsErr } = await supabase
    .from('tickets')
    .insert([
      {
        property_id: props[0].property_id,
        tenant_id: tenantA,
        category: 'PLUMBING',
        urgency_level: 'High',
        raw_text: 'Kitchen sink ka main mixer tap leak ho raha hai aur cabinet neechay paani jama hai.',
        status: 'Open',
      },
      {
        property_id: props[1].property_id,
        tenant_id: tenantB,
        category: 'ELECTRICAL',
        urgency_level: 'Critical',
        raw_text: 'Main distribution breaker tripping whenever water motor turns on.',
        status: 'In Progress',
      },
      {
        property_id: props[2].property_id,
        tenant_id: tenantA,
        category: 'CARPENTRY',
        urgency_level: 'Medium',
        raw_text: 'Bedroom balcony sliding lock jammed after rain.',
        status: 'Open',
      },
      {
        property_id: props[0].property_id,
        tenant_id: tenantB,
        category: 'OTHER',
        urgency_level: 'Low',
        raw_text: 'Bathroom exhaust fan making rattling noise during operation.',
        status: 'Resolved',
      },
    ])
    .select()

  if (ticketsErr) throw ticketsErr

  const { error: quotesErr } = await supabase.from('contractor_quotes').insert([
    {
      ticket_id: ticketRows[0].ticket_id,
      contractor_name: 'Raza Plumbing Works',
      quoted_amount_pkr: 6800,
      market_benchmark_pkr: 4400,
      variance_percent: 54.55,
      is_overcharged_alert: true,
      ai_justification:
        'Brass single-lever mixer tap plus standard plumber visit averages PKR 4,400 in Gujrat hardware markets (+55% markup detected).',
      approval_status: 'Pending',
    },
    {
      ticket_id: ticketRows[1].ticket_id,
      contractor_name: 'Al-Noor Electricians',
      quoted_amount_pkr: 3600,
      market_benchmark_pkr: 3400,
      variance_percent: 5.88,
      is_overcharged_alert: false,
      ai_justification:
        '32A Schneider breaker replacement and motor load check matches local Pakistani electrician rates.',
      approval_status: 'Approved',
    },
    {
      ticket_id: ticketRows[2].ticket_id,
      contractor_name: 'Sadiq Woodcraft',
      quoted_amount_pkr: 5900,
      market_benchmark_pkr: 3900,
      variance_percent: 51.28,
      is_overcharged_alert: true,
      ai_justification:
        'Sliding door lock assembly plus alignment typically costs PKR 3,500 to 4,100 in Lahore; labor charge is inflated.',
      approval_status: 'Pending',
    },
  ])

  if (quotesErr) throw quotesErr

  const { error: baselinesErr } = await supabase.from('room_baselines').insert([
    {
      property_id: props[0].property_id,
      inspection_type: 'move_in',
      image_url: 'move-in/chenab-living-room.jpg',
      similarity_score: 0.985,
      damage_flag: false,
    },
    {
      property_id: props[1].property_id,
      inspection_type: 'periodic',
      image_url: 'periodic/gt-road-meter-panel.jpg',
      similarity_score: 0.912,
      damage_flag: false,
    },
    {
      property_id: props[2].property_id,
      inspection_type: 'move_out',
      image_url: 'move-out/model-town-kitchen-wall.jpg',
      similarity_score: 0.642,
      damage_flag: true,
    },
  ])

  if (baselinesErr) throw baselinesErr

  const { error: rentErr } = await supabase.from('rent_records').insert([
    {
      property_id: props[0].property_id,
      billing_month: 'December 2026',
      tenant_name: 'Bilal Ahmed',
      amount_pkr: 45000,
      status: 'PAID',
    },
    {
      property_id: props[1].property_id,
      billing_month: 'December 2026',
      tenant_name: 'Usman Tariq',
      amount_pkr: 38000,
      status: 'PENDING',
    },
    {
      property_id: props[2].property_id,
      billing_month: 'December 2026',
      tenant_name: 'Bilal Ahmed',
      amount_pkr: 72000,
      status: 'UNPAID',
    },
  ])

  if (rentErr) throw rentErr
}
