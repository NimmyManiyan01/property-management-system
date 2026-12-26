create table pa_work_order (
    work_id uuid primary key references pa_work(id) on delete cascade,
    vendor_id uuid references tn_vendor,
    quote_amount numeric(14,2) check (quote_amount is null or quote_amount >= 0),
    sla_due_on date,
    approval_status text not null default 'NOT_REQUESTED'
        check (approval_status in ('NOT_REQUESTED','PENDING_OWNER','APPROVED','REJECTED')),
    assignment_status text not null default 'UNASSIGNED'
        check (assignment_status in ('UNASSIGNED','PROPOSED','ASSIGNED','IN_PROGRESS','AWAITING_CLOSURE','CLOSED')),
    proposal_note text not null default '',
    owner_note text not null default '',
    approved_by text,
    approved_at timestamptz,
    assigned_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index pa_work_order_approval_idx on pa_work_order(approval_status, updated_at desc);
create index pa_work_order_vendor_idx on pa_work_order(vendor_id);

create table pa_work_order_event (
    id bigint generated always as identity primary key,
    work_id uuid not null references pa_work(id) on delete cascade,
    actor text not null,
    event_type text not null,
    note text not null default '',
    created_at timestamptz not null default now()
);

create index pa_work_order_event_idx on pa_work_order_event(work_id, created_at desc, id desc);

insert into pa_work_order(work_id, sla_due_on)
select id, due_on from pa_work where kind='WORK_ORDER'
on conflict (work_id) do nothing;
