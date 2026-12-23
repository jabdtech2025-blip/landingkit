-- LandingKit v9 · Tahap 8 · Bisnis: invoice & kuitansi, ringkasan admin
-- Aman dijalankan ulang. Tanpa file ini: invoice/kuitansi tetap bisa dicetak (tanpa identitas penagih),
-- tab Ringkasan admin menampilkan pesan untuk menjalankan migrasi.

-- 1) Identitas penagih di invoice & kuitansi
alter table public.platform_settings add column if not exists billing_name text not null default '';
alter table public.platform_settings add column if not exists billing_address text not null default '';
alter table public.platform_settings add column if not exists billing_email text not null default '';
alter table public.platform_settings add column if not exists billing_phone text not null default '';
alter table public.platform_settings add column if not exists billing_tax_id text not null default '';
alter table public.platform_settings add column if not exists billing_note text not null default '';

create or replace function public.admin_save_settings(p_patch jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Khusus admin'; end if;
  update public.platform_settings set
    trial_days = coalesce((p_patch->>'trial_days')::int, trial_days),
    trial_plan = coalesce(p_patch->>'trial_plan', trial_plan),
    announcement = coalesce(left(p_patch->>'announcement', 500), announcement),
    turnstile_required = coalesce((p_patch->>'turnstile_required')::boolean, turnstile_required),
    billing_name = coalesce(left(p_patch->>'billing_name', 120), billing_name),
    billing_address = coalesce(left(p_patch->>'billing_address', 300), billing_address),
    billing_email = coalesce(left(p_patch->>'billing_email', 120), billing_email),
    billing_phone = coalesce(left(p_patch->>'billing_phone', 40), billing_phone),
    billing_tax_id = coalesce(left(p_patch->>'billing_tax_id', 40), billing_tax_id),
    billing_note = coalesce(left(p_patch->>'billing_note', 300), billing_note)
  where id = 1;
  perform public.log_action('settings.update', left(p_patch::text, 200));
end $$;
grant execute on function public.admin_save_settings(jsonb) to authenticated;

-- 2) Ringkasan bisnis untuk dasbor admin
create or replace function public.admin_overview()
returns json language plpgsql stable security definer set search_path = public as $$
declare r json;
begin
  if not public.is_admin() then raise exception 'Khusus admin.'; end if;
  select json_build_object(
    'users_total', (select count(*) from public.profiles),
    'users_new_30d', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'users_new_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'paying', (select count(distinct p.id) from public.profiles p
               where p.plan <> 'free' and p.plan_until > now()
                 and exists (select 1 from public.invoices i where i.user_id = p.id and i.status = 'paid')),
    'trials', (select count(*) from public.profiles p
               where p.plan <> 'free' and p.plan_until > now()
                 and not exists (select 1 from public.invoices i where i.user_id = p.id and i.status = 'paid')),
    'by_plan', coalesce((select json_agg(json_build_object('plan', x.plan, 'n', x.n) order by x.n desc) from (
                 select plan, count(*) n from public.profiles where plan <> 'free' and plan_until > now() group by plan) x), '[]'::json),
    'revenue_this_month', (select coalesce(sum(amount), 0) from public.invoices where status = 'paid' and paid_at >= date_trunc('month', now())),
    'revenue_last_month', (select coalesce(sum(amount), 0) from public.invoices where status = 'paid'
                             and paid_at >= date_trunc('month', now()) - interval '1 month' and paid_at < date_trunc('month', now())),
    -- pendapatan bulanan berulang: tagihan lunas yang masih berjalan, dibagi jumlah bulannya
    'mrr', (select coalesce(round(sum(i.amount::numeric / i.months)), 0) from public.invoices i
             join public.profiles p on p.id = i.user_id
             where i.status = 'paid' and p.plan_until > now() and i.paid_at > now() - make_interval(months => i.months)),
    'revenue_12m', coalesce((select json_agg(json_build_object('month', to_char(m, 'YYYY-MM'), 'amount', coalesce(s.amount, 0)) order by m)
                    from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m
                    left join (select date_trunc('month', paid_at) mo, sum(amount) amount from public.invoices where status = 'paid' group by 1) s on s.mo = m), '[]'::json),
    'signups_12w', coalesce((select json_agg(json_build_object('week', to_char(w, 'YYYY-MM-DD'), 'n', coalesce(s.n, 0)) order by w)
                    from generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '1 week') w
                    left join (select date_trunc('week', created_at) wk, count(*) n from public.profiles group by 1) s on s.wk = w), '[]'::json),
    'invoices_unpaid', (select count(*) from public.invoices where status = 'unpaid'),
    'invoices_unpaid_amount', (select coalesce(sum(amount), 0) from public.invoices where status = 'unpaid'),
    'pages_total', (select count(*) from public.pages),
    'pages_published', (select count(*) from public.pages where published),
    'leads_30d', (select count(*) from public.leads where created_at > now() - interval '30 days'),
    'views_30d', (select count(*) from public.events where type = 'view' and created_at > now() - interval '30 days'),
    'reports_open', (select count(*) from public.abuse_reports where status = 'open'),
    'churn_30d', (select count(*) from public.profiles p where p.plan_until between now() - interval '30 days' and now()
                    and exists (select 1 from public.invoices i where i.user_id = p.id and i.status = 'paid'))
  ) into r;
  return r;
end $$;
grant execute on function public.admin_overview() to authenticated;
