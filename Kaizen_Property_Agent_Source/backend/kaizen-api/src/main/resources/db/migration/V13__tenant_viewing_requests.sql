create table tn_viewing_request (
    id uuid primary key default gen_random_uuid(),
    username text not null references tn_profile(username),
    listing_id uuid not null references tn_listing(id),
    preferred_date date not null,
    preferred_window text not null check (preferred_window in ('MORNING','AFTERNOON','EVENING')),
    note text not null default '',
    status text not null default 'REQUESTED' check (status in ('REQUESTED','CONFIRMED','DECLINED','CANCELLED','COMPLETED')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index tn_viewing_request_tenant_idx on tn_viewing_request(username,created_at desc);
create index tn_viewing_request_listing_idx on tn_viewing_request(listing_id,status,preferred_date);
