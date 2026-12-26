alter table pa_work_order add column closure_status text not null default 'NOT_REQUESTED'
    check (closure_status in ('NOT_REQUESTED','PENDING_OWNER','APPROVED','REJECTED'));
alter table pa_work_order add column closure_note text not null default '';
alter table pa_work_order add column closed_by text;
alter table pa_work_order add column closed_at timestamptz;

create index pa_work_order_closure_idx on pa_work_order(closure_status, updated_at desc);
