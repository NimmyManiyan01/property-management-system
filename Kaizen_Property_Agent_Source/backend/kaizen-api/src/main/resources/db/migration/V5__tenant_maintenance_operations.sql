create table tn_vendor (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    company text not null,
    trade text not null,
    phone text,
    email text,
    rating numeric(2,1) check (rating between 1 and 5),
    verified boolean not null default false
);

alter table tn_ticket add column vendor_id uuid references tn_vendor;
alter table tn_ticket add column scheduled_for timestamptz;
alter table tn_ticket add column resolved_at timestamptz;

create index tn_ticket_vendor_idx on tn_ticket(vendor_id);

create table tn_ticket_attachment (
    id uuid primary key default gen_random_uuid(),
    ticket_id uuid not null references tn_ticket on delete cascade,
    file_name text not null,
    content_type text not null,
    size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
    content bytea not null,
    uploaded_by text not null references tn_profile(username),
    uploaded_at timestamptz not null default now()
);
create index tn_ticket_attachment_ticket_idx on tn_ticket_attachment(ticket_id, uploaded_at desc);

insert into tn_vendor(id,name,company,trade,phone,email,rating,verified) values
('10000000-0000-0000-0003-000000000001','Daniel Pereira','CoolCore Technical Services','HVAC & cooling systems','+974 5550 1420','dispatch@coolcore.example',4.8,true),
('10000000-0000-0000-0003-000000000002','Maya Thomas','FlowRight Property Care','Plumbing & general repairs','+974 5550 2188','service@flowright.example',4.6,true),
('10000000-0000-0000-0003-000000000003','Rashid Khan','BrightLine Facilities','Electrical & lighting','+974 5550 3094','help@brightline.example',4.7,true)
on conflict (id) do nothing;

update tn_ticket set vendor_id='10000000-0000-0000-0003-000000000001'::uuid,
    scheduled_for=now()+interval '1 day'
where title='Air conditioning service' and vendor_id is null;
update tn_ticket set vendor_id='10000000-0000-0000-0003-000000000002'::uuid,
    scheduled_for=now()+interval '3 days'
where title='Kitchen tap leak' and vendor_id is null;
update tn_ticket set vendor_id='10000000-0000-0000-0003-000000000003'::uuid,
    resolved_at=created_at+interval '1 day'
where title='Hall light replacement' and vendor_id is null;
