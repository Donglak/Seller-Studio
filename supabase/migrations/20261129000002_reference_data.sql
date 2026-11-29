-- Reference data required in every environment (not test data — that lives in seed.sql).
-- Prices/credits are launch hypotheses (docs/DECISIONS.md D-12, D-13); tune after Sprint 7 cost tests.

insert into public.modules (slug, code, name, status, sort_order) values
  ('research',        'APP01', 'Opportunity Finder',      'active',  1),
  ('product-factory', 'APP02', 'Product Factory',         'planned', 2),
  ('kids-creator',    'APP03', 'Kids Activity Creator',   'planned', 3),
  ('listing-studio',  'APP04', 'Listing & Mockup Studio', 'planned', 4),
  ('planner',         'APP05', 'Planner Generator',       'planned', 5),
  ('art-studio',      'APP06', 'Printable Art Studio',    'planned', 6);

-- R1.0 sells only free / research / founding. Others exist but are inactive.
insert into public.plans (code, name, price_cents, interval, credits_per_period, allows_deep, active) values
  ('free',               'Free',                   0, 'none',    3, false, true),
  ('research_monthly',   'Research',             999, 'month',  60, true,  true),
  ('research_yearly',    'Research (annual)',   7900, 'year',   60, true,  true),
  ('founding_monthly',   'Founding Member',     2900, 'month', 150, true,  true),
  ('creator_monthly',    'Creator',             1999, 'month', 100, true,  false),
  ('education_monthly',  'Education',           2499, 'month', 120, true,  false),
  ('seller_pro_monthly', 'Seller Pro',          2999, 'month', 150, true,  false),
  ('all_in_one_monthly', 'All-in-One',          4999, 'month', 300, true,  false),
  ('all_in_one_yearly',  'All-in-One (annual)', 39900,'year',  300, true,  false);

-- Plan -> module mapping.
insert into public.plan_modules (plan_id, module_id)
select p.id, m.id from public.plans p join public.modules m on (
  (p.code in ('free','research_monthly','research_yearly') and m.slug = 'research') or
  (p.code = 'creator_monthly'    and m.slug in ('research','product-factory')) or
  (p.code = 'education_monthly'  and m.slug in ('research','product-factory','kids-creator')) or
  (p.code = 'seller_pro_monthly' and m.slug in ('research','product-factory','listing-studio')) or
  (p.code in ('founding_monthly','all_in_one_monthly','all_in_one_yearly'))  -- all six modules
);
