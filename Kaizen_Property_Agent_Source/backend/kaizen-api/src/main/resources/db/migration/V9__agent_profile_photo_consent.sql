create table pa_agent_profile_photo (
    username text primary key references pa_broker(username),
    file_name text not null,
    content_type text not null check (content_type in ('image/jpeg','image/png','image/webp')),
    content bytea not null,
    visibility text not null default 'PRIVATE' check (visibility in ('PRIVATE','PENDING_APPROVAL','PUBLIC')),
    owner_consent boolean not null default false,
    admin_consent boolean not null default false,
    uploaded_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
