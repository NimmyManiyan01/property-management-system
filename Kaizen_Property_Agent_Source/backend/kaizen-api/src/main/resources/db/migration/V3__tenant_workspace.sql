create table tn_profile (
    username text primary key,
    display_name text not null,
    email text not null
);
create table tn_lease (
    id uuid primary key default gen_random_uuid(),
    username text not null references tn_profile,
    property_code text not null,
    residence text not null,
    unit text not null,
    contract text not null unique,
    currency char(3) not null check (currency in ('QAR','AED')),
    monthly_rent numeric(12,2) not null check (monthly_rent > 0),
    start_on date not null,
    end_on date not null check (end_on >= start_on),
    status text not null check (status in ('ACTIVE','ENDED','PENDING'))
);
create unique index tn_one_active_lease on tn_lease(username) where status = 'ACTIVE';
create table tn_posting (
    id uuid primary key default gen_random_uuid(),
    lease_id uuid not null references tn_lease,
    posted_on date not null,
    description text not null,
    kind text not null check (kind in ('CHARGE','PAYMENT')),
    amount numeric(12,2) not null check(amount > 0)
);
create index tn_posting_lease_period on tn_posting(lease_id, posted_on);
create table tn_document (
    id uuid primary key default gen_random_uuid(),
    lease_id uuid not null references tn_lease,
    title text not null,
    body text not null
);
create table tn_broker (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    agency text not null,
    license text not null unique,
    market text not null
);
create table tn_listing (
    id uuid primary key default gen_random_uuid(),
    code text not null unique,
    title text not null,
    area text not null,
    beds integer not null check (beds between 0 and 12),
    currency char(3) not null check (currency in ('QAR','AED')),
    rent numeric(12,2) not null check (rent > 0),
    latitude double precision not null check (latitude between -90 and 90),
    longitude double precision not null check (longitude between -180 and 180),
    amenities text not null,
    broker_id uuid not null references tn_broker,
    published boolean not null default false
);
create table tn_saved (
    username text not null references tn_profile,
    listing_id uuid not null references tn_listing,
    primary key (username, listing_id)
);
create table tn_reservation (
    id uuid primary key default gen_random_uuid(),
    username text not null references tn_profile,
    listing_id uuid not null references tn_listing,
    expires_at timestamptz not null,
    status text not null check (status in ('HELD','CANCELLED','EXPIRED'))
);
create unique index tn_one_hold on tn_reservation(listing_id) where status = 'HELD';
create table tn_ticket (
    id uuid primary key default gen_random_uuid(),
    lease_id uuid not null references tn_lease,
    title text not null,
    category text not null,
    description text not null,
    status text not null check (status in ('OPEN','ASSIGNED','AWAITING_TENANT','TENANT_CONFIRMED','OWNER_CLOSED')),
    created_at timestamptz not null default now()
);
create table tn_condition (
    id uuid primary key default gen_random_uuid(),
    lease_id uuid not null references tn_lease,
    room text not null,
    observation text not null,
    response text check (response in ('ACKNOWLEDGED','FOLLOW_UP'))
);
create table tn_notice (
    id uuid primary key default gen_random_uuid(),
    username text not null references tn_profile,
    title text not null,
    message text not null,
    seen boolean not null default false,
    created_at timestamptz not null default now()
);
create table tn_feedback (
    id uuid primary key default gen_random_uuid(),
    lease_id uuid not null references tn_lease,
    rating integer not null check(rating between 1 and 5),
    comment text not null,
    created_at timestamptz not null default now()
);
create table tn_reference (
    id uuid primary key default gen_random_uuid(),
    username text not null references tn_profile,
    label text not null,
    latitude double precision not null check (latitude between -90 and 90),
    longitude double precision not null check (longitude between -180 and 180)
);

create table tn_application (
    reservation_id uuid primary key references tn_reservation,
    submitted_at timestamptz not null default now()
);
