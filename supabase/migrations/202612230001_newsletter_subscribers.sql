create table if not exists public.newsletter_subscribers (
  id bigint generated always as identity primary key,
  email text not null unique check (char_length(email) between 3 and 254),
  subscribed_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

revoke all on public.newsletter_subscribers from public, anon, authenticated;
grant all on public.newsletter_subscribers to service_role;
grant usage, select on sequence public.newsletter_subscribers_id_seq to service_role;
