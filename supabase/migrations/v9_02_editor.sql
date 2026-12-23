-- LandingKit v9 · Tahap 3 (Editor I): "Bagian saya" — bagian buatan sendiri yang bisa dipakai ulang di halaman lain
-- Jalankan setelah v9_01_fondasi.sql. Aman dijalankan ulang.
-- Sebelum dijalankan, editor tetap normal; tombol "Simpan ke Bagian saya" menampilkan pesan bahwa fitur belum aktif.

create table if not exists public.user_sections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  block jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists user_sections_owner_idx on public.user_sections(owner_id, created_at desc);
alter table public.user_sections enable row level security;
drop policy if exists "pemilik bagian" on public.user_sections;
create policy "pemilik bagian" on public.user_sections for all using (public.can_access(owner_id)) with check (public.can_edit(owner_id));

create or replace function public.limit_user_sections()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.user_sections where owner_id = new.owner_id) >= 100 then raise exception 'Maksimal 100 bagian tersimpan.'; end if;
  if length(new.block::text) > 100000 then raise exception 'Bagian terlalu besar untuk disimpan.'; end if;
  if jsonb_typeof(new.block) <> 'object' or coalesce(new.block->>'type', '') = '' then raise exception 'Data bagian tidak valid.'; end if;
  return new;
end $$;
drop trigger if exists user_sections_limit on public.user_sections;
create trigger user_sections_limit before insert on public.user_sections for each row execute function public.limit_user_sections();
