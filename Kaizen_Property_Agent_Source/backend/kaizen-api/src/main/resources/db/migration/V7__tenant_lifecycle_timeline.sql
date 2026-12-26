create table tn_lifecycle_event (
    id uuid primary key default gen_random_uuid(),
    username text not null references tn_profile,
    lease_id uuid references tn_lease,
    event_type text not null check (event_type in (
        'REGISTRATION','APPLICATION_SUBMITTED','LEASE_ACTIVATED','MOVE_IN_INSPECTION',
        'ACTIVE_TENANCY','MOVE_OUT_INSPECTION','KEY_HANDOVER','TENANCY_CLOSED'
    )),
    event_at timestamptz not null,
    status text not null check (status in ('COMPLETED','CURRENT','PLANNED')),
    note text not null default '',
    created_at timestamptz not null default now()
);
create index tn_lifecycle_user_timeline_idx on tn_lifecycle_event(username,event_at,id);

insert into tn_lifecycle_event(username,lease_id,event_type,event_at,status,note)
select 'tariq','10000000-0000-0000-0001-000000000001'::uuid,event_type,event_at,status,note
from (values
    ('REGISTRATION',timestamptz '2025-12-20 09:00:00+03','COMPLETED','Tenant profile registered and identity record created.'),
    ('APPLICATION_SUBMITTED',timestamptz '2025-12-23 11:30:00+03','COMPLETED','Lease application submitted to the leasing team.'),
    ('LEASE_ACTIVATED',timestamptz '2026-01-01 09:00:00+03','COMPLETED','Contract and deposit verified; tenancy activated.'),
    ('MOVE_IN_INSPECTION',timestamptz '2026-01-01 10:00:00+03','COMPLETED','Condition passport created for the move-in handover.'),
    ('ACTIVE_TENANCY',timestamptz '2026-01-01 12:00:00+03','CURRENT','Active tenancy with maintenance, documents and payment records.'),
    ('MOVE_OUT_INSPECTION',timestamptz '2026-12-29 10:00:00+03','PLANNED','Final condition inspection to be completed before handover.'),
    ('KEY_HANDOVER',timestamptz '2026-12-31 16:00:00+03','PLANNED','Keys and access devices to be returned to the property team.'),
    ('TENANCY_CLOSED',timestamptz '2026-12-31 17:00:00+03','PLANNED','Final balance, documents and closure confirmation.' )
) lifecycle(event_type,event_at,status,note)
where not exists (select 1 from tn_lifecycle_event e where e.username='tariq' and e.event_type=lifecycle.event_type);

insert into tn_lifecycle_event(username,event_type,event_at,status,note)
select 'amina','REGISTRATION',now(),'COMPLETED','Tenant profile registered and ready for property discovery.'
where not exists (select 1 from tn_lifecycle_event where username='amina' and event_type='REGISTRATION');
