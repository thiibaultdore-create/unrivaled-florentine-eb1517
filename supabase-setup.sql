-- À exécuter dans Supabase > SQL Editor
create extension if not exists pgcrypto;
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('EX','DP','AUTRE')),
  title text not null,
  price numeric(10,2) not null default 0,
  status text not null default 'available' check (status in ('available','reserved','sold')),
  visible boolean not null default true,
  front_url text,
  back_url text,
  video_url text,
  psa_url text,
  created_at timestamptz not null default now()
);
alter table public.cards enable row level security;
-- Les lectures/écritures passent par la fonction Netlify avec la clé service role.
-- Ne créez aucune policy publique et ne mettez JAMAIS la service role key dans le navigateur.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('quazahrr','quazahrr',true,47185920,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime','video/webm'])
on conflict (id) do update set public=true,file_size_limit=47185920;

-- Si la table cards existe déjà, exécuter aussi cette migration :
-- alter table public.cards add column if not exists psa_url text;
