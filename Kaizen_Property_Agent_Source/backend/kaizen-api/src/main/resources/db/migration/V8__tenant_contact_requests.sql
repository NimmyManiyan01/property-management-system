create table tn_contact_request (
    id uuid primary key default gen_random_uuid(),
    tenant_username text not null references tn_profile(username),
    lease_id uuid not null references tn_lease,
    ticket_id uuid references tn_ticket,
    recipient_type text not null check (recipient_type in ('PROPERTY_AGENT','PROPERTY_OWNER')),
    recipient_username text not null,
    category text not null check (category in ('MAINTENANCE','LEASING','PAYMENTS','MOVE_OUT','GENERAL')),
    subject text not null,
    message text not null,
    urgency text not null check (urgency in ('NORMAL','URGENT')),
    status text not null default 'OPEN' check (status in ('OPEN','IN_REVIEW','RESPONDED','CLOSED')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index tn_contact_request_recipient_idx on tn_contact_request(recipient_type,recipient_username,status,created_at desc);
create index tn_contact_request_tenant_idx on tn_contact_request(tenant_username,created_at desc);
