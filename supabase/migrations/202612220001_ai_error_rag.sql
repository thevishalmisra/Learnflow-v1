create extension if not exists vector with schema extensions;

create table if not exists public.error_knowledge (
  id bigint generated always as identity primary key,
  source_id text not null unique,
  title text not null,
  content text not null,
  language text not null,
  error_type text not null default 'unknown',
  source_name text not null default 'LearnFlow',
  source_url text,
  embedding extensions.vector(768) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.error_knowledge enable row level security;

create index if not exists error_knowledge_embedding_hnsw
  on public.error_knowledge
  using hnsw (embedding extensions.vector_cosine_ops);

create index if not exists error_knowledge_language_idx
  on public.error_knowledge (language, error_type);

create or replace function public.match_error_knowledge(
  query_embedding extensions.vector(768),
  filter_language text,
  filter_error_type text default null,
  match_threshold float default 0.55,
  match_count int default 5
)
returns table (
  id bigint,
  title text,
  content text,
  language text,
  error_type text,
  source_name text,
  source_url text,
  similarity float
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    knowledge.id,
    knowledge.title,
    knowledge.content,
    knowledge.language,
    knowledge.error_type,
    knowledge.source_name,
    knowledge.source_url,
    1 - (knowledge.embedding <=> query_embedding) as similarity
  from public.error_knowledge as knowledge
  where knowledge.language = filter_language
    and (filter_error_type is null or knowledge.error_type = filter_error_type or knowledge.error_type = 'general')
    and 1 - (knowledge.embedding <=> query_embedding) >= match_threshold
  order by knowledge.embedding <=> query_embedding
  limit least(greatest(match_count, 1), 10);
$$;

revoke all on public.error_knowledge from anon, authenticated;
revoke all on function public.match_error_knowledge(extensions.vector, text, text, float, int) from public, anon, authenticated;
grant all on public.error_knowledge to service_role;
grant usage, select on sequence public.error_knowledge_id_seq to service_role;
grant execute on function public.match_error_knowledge(extensions.vector, text, text, float, int) to service_role;
