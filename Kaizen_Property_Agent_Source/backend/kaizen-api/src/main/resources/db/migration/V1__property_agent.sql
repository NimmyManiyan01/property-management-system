create table pa_broker (
    username text primary key,
    company_id text not null,
    display_name text not null,
    agency text not null,
    brokerage text not null,
    market text not null check (market in ('QATAR', 'DUBAI')),
    region text not null,
    licence_no text not null,
    licence_expires date not null,
    licence_checked date,
    verified boolean not null default false,
    completed_count integer not null default 0 check (completed_count >= 0),
    owner_rating numeric(2,1) check (owner_rating between 1 and 5),
    tenant_rating numeric(2,1) check (tenant_rating between 1 and 5),
    unique (market, licence_no)
);
create table pa_property (
    id uuid primary key default gen_random_uuid(),
    code text not null unique,
    company_id text not null,
    agent_username text not null references pa_broker(username),
    owner_username text not null,
    name text not null,
    district text not null,
    market text not null check (market in ('QATAR', 'DUBAI')),
    type text not null check (type in ('RESIDENTIAL', 'COMMERCIAL', 'MIXED')),
    purpose text not null check (purpose in ('RENT', 'SALE', 'UPCOMING')),
    latitude double precision not null check (latitude between -90 and 90),
    longitude double precision not null check (longitude between -180 and 180),
    address text not null,
    created_at timestamptz not null default now()
);
create index pa_property_scope_idx on pa_property(company_id, agent_username, market);
create table pa_unit (
    id uuid primary key default gen_random_uuid(),
    property_id uuid not null references pa_property(id),
    label text not null,
    beds integer not null check (beds between 0 and 50),
    area_sqm numeric(10,2) not null check (area_sqm > 0),
    monthly_rent numeric(14,2) not null check (monthly_rent >= 0),
    occupancy text not null check (occupancy in ('VACANT','OCCUPIED','OFFLINE')),
    vacant_since date,
    cleaning boolean not null default false,
    mep boolean not null default false,
    inspection boolean not null default false,
    version integer not null default 0,
    unique (property_id, label),
    unique (property_id, id),
    check ((occupancy = 'VACANT') = (vacant_since is not null))
);
create table pa_work (
    id uuid primary key default gen_random_uuid(),
    property_id uuid not null references pa_property(id),
    unit_id uuid,
    kind text not null check (kind in ('MANDATE','LISTING','ENQUIRY','VIEWING','OFFER','ONBOARDING','LEASE','WORK_ORDER','DOCUMENT','BUILDING_ASSET','COMPLIANCE','FINANCE','CONDITION')),
    title text not null,
    note text not null default '',
    status text not null,
    due_on date,
    appointment_at timestamptz,
    amount numeric(14,2) check (amount >= 0),
    source text,
    parent_id uuid references pa_work(id),
    version integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    foreign key (property_id, unit_id) references pa_unit(property_id, id)
);
-- A single current award per unit. Releasing an accepted offer is an owner action.
create unique index pa_offer_award_idx on pa_work(unit_id) where kind='OFFER' and status='ACCEPTED';
create unique index pa_listing_live_idx on pa_work(unit_id) where kind='LISTING' and status='PUBLISHED';
create index pa_work_scope_idx on pa_work(property_id, kind, due_on);
create table pa_saved_property (
    username text not null references pa_broker(username),
    property_id uuid not null references pa_property(id),
    primary key (username, property_id)
);
create table pa_notification_read (
    username text not null references pa_broker(username),
    work_id uuid not null references pa_work(id),
    version integer not null,
    primary key (username, work_id, version)
);
create table pa_audit (
    id bigint generated always as identity primary key,
    property_id uuid not null references pa_property(id),
    target_id uuid not null,
    actor text not null,
    action text not null,
    created_at timestamptz not null default now()
);
create index pa_audit_target_idx on pa_audit(property_id, target_id, id);
create table pa_market_licence (
    username text not null references pa_broker(username),
    market text not null check (market in ('QATAR','DUBAI')),
    licence_no text not null,
    expires_on date not null,
    checked_on date,
    verified boolean not null default false,
    primary key(username, market),
    unique(market, licence_no)
);
