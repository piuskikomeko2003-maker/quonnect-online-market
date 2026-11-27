-- ====================================================================
-- Quonnect shared seed (Phase 1)
--
-- Run AFTER all migrations. Idempotent: every insert is guarded by a fixed
-- primary key and ON CONFLICT DO NOTHING.
--
-- Test logins (email / password):
--   nakato@quonnect.test   / Quonnect123!   (vendor, Nakato Fresh Foods)
--   aminah@quonnect.test   / Quonnect123!   (vendor, Amina Beauty Bar)
--   sarah@quonnect.test    / Quonnect123!   (customer)
--   admin@quonnect.test    / Quonnect123!   (platform admin)
--
-- NOTE: auth users are inserted directly with pgcrypto hashes for local /
-- staging seeding only. In production use the app's signup flow instead.
-- ====================================================================

BEGIN;

-- Keep the profile role guard from blocking the explicit admin seed.
ALTER TABLE public.profiles DISABLE TRIGGER profiles_guard_role;

-- ==================================================================
-- 1. Auth users (one identity for both apps)
-- ==================================================================
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
)
VALUES
  ('00000000-0000-0000-0000-000000000000', '55555555-5555-4555-8555-555555555555', 'authenticated', 'authenticated',
   'sarah@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   jsonb_build_object('full_name', 'Sarah Namutebi', 'phone', '+256 772 908 441'),
   now() - interval '2 years', now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '66666666-6666-4666-8666-666666666666', 'authenticated', 'authenticated',
   'admin@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb,
   jsonb_build_object('full_name', 'Platform Admin'),
   now() - interval '2 years', now(), '', '', '', '')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-000000000001', 'authenticated', 'authenticated',
  'nakato@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Nakato Fresh Foods', 'phone', '+256 700 112 233'),
  now() - interval '2 years', now(), '', '', '', ''
) ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-000000000002', 'authenticated', 'authenticated',
  'aminah@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Amina Beauty Bar', 'phone', '+256 772 445 901'),
  now() - interval '2 years', now(), '', '', '', ''
) ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-000000000003', 'authenticated', 'authenticated',
  'kato@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Kato Textiles & Craft', 'phone', '+256 782 990 214'),
  now() - interval '2 years', now(), '', '', '', ''
) ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-000000000004', 'authenticated', 'authenticated',
  'ssemakula@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Ssemakula Coffee Co.', 'phone', '+256 701 883 450'),
  now() - interval '2 years', now(), '', '', '', ''
) ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-000000000005', 'authenticated', 'authenticated',
  'zuri@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Zuri Shoes & Leather', 'phone', '+256 760 224 118'),
  now() - interval '2 years', now(), '', '', '', ''
) ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-000000000006', 'authenticated', 'authenticated',
  'njeri@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Mama Njeri Organics', 'phone', '+256 774 552 330'),
  now() - interval '2 years', now(), '', '', '', ''
) ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-000000000007', 'authenticated', 'authenticated',
  'techmart@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'TechMart UG', 'phone', '+256 708 665 019'),
  now() - interval '2 years', now(), '', '', '', ''
) ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-000000000008', 'authenticated', 'authenticated',
  'karamoja@quonnect.test', crypt('Quonnect123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', 'Crafts of Karamoja', 'phone', '+256 785 331 207'),
  now() - interval '2 years', now(), '', '', '', ''
) ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT gen_random_uuid(), u.id,
       jsonb_build_object('sub', u.id::text, 'email', u.email),
       'email', u.id::text, now(), now(), now()
FROM auth.users u
WHERE u.email LIKE '%@quonnect.test'
ON CONFLICT DO NOTHING;

-- ==================================================================
-- 2. Profiles
-- ==================================================================
UPDATE public.profiles SET full_name = 'Sarah Namutebi', phone = '+256 772 908 441'
WHERE id = '55555555-5555-4555-8555-555555555555' AND full_name IS NULL;
UPDATE public.profiles SET full_name = 'Platform Admin', role = 'admin'
WHERE id = '66666666-6666-4666-8666-666666666666';
UPDATE public.profiles SET full_name = 'Nakato Fresh Foods', phone = '+256 700 112 233'
WHERE id = '44444444-4444-4444-8444-000000000001' AND full_name IS NULL;
UPDATE public.profiles SET full_name = 'Amina Beauty Bar', phone = '+256 772 445 901'
WHERE id = '44444444-4444-4444-8444-000000000002' AND full_name IS NULL;
UPDATE public.profiles SET full_name = 'Kato Textiles & Craft', phone = '+256 782 990 214'
WHERE id = '44444444-4444-4444-8444-000000000003' AND full_name IS NULL;
UPDATE public.profiles SET full_name = 'Ssemakula Coffee Co.', phone = '+256 701 883 450'
WHERE id = '44444444-4444-4444-8444-000000000004' AND full_name IS NULL;
UPDATE public.profiles SET full_name = 'Zuri Shoes & Leather', phone = '+256 760 224 118'
WHERE id = '44444444-4444-4444-8444-000000000005' AND full_name IS NULL;
UPDATE public.profiles SET full_name = 'Mama Njeri Organics', phone = '+256 774 552 330'
WHERE id = '44444444-4444-4444-8444-000000000006' AND full_name IS NULL;
UPDATE public.profiles SET full_name = 'TechMart UG', phone = '+256 708 665 019'
WHERE id = '44444444-4444-4444-8444-000000000007' AND full_name IS NULL;
UPDATE public.profiles SET full_name = 'Crafts of Karamoja', phone = '+256 785 331 207'
WHERE id = '44444444-4444-4444-8444-000000000008' AND full_name IS NULL;
ALTER TABLE public.profiles ENABLE TRIGGER profiles_guard_role;

-- ==================================================================
-- 3. Vendors (source of truth) + stalls
-- ==================================================================
INSERT INTO public.vendors (
  id, user_id, owner_id, owner_name, business_name, stall_name, slug, category, region,
  location, phone, whatsapp, email, description, market_meta, logo_url, banner_url,
  is_market_active, is_verified, rating_average, review_count, followers_count
) VALUES (
  '11111111-1111-4111-8111-000000000001', '44444444-4444-4444-8444-000000000001', '44444444-4444-4444-8444-000000000001', 'Nakato Fresh Foods',
  'Nakato Fresh Foods', 'Nakato Fresh Foods', 'nakato-fresh', 'fresh-produce', 'Kampala',
  'Nakawa Market, Kampala', '+256 700 112 233', '+256700112233', 'nakato@quonnect.test', 'Family-run fresh produce stall serving Nakawa for six years. We buy directly from smallholder farms in Mukono and Wakiso every morning, so what you order today was in the soil yesterday.',
  '{"initials":"NF","avatarBg":"#0F5C50","banner":"linear-gradient(120deg, #06352d 0%, #0f5c50 55%, #2f8f6f 100%)","trustScore":96,"responseRate":98,"shipsNationwide":true,"badges":["Top Rated Seller","Same-day dispatch"],"categories":["fresh-produce","foods-snacks"],"pickup":true,"boda":true,"joined":"Mar 2020","city":"Kampala"}', NULL, NULL, true, true, 4.9, 1284, 3240
) ON CONFLICT (id) DO NOTHING;
UPDATE public.stalls SET name = 'Nakato Fresh Foods', tagline = 'Farm-picked produce, delivered the same day.', accent_color = '#0F5C50'
WHERE vendor_id = '11111111-1111-4111-8111-000000000001';
INSERT INTO public.vendors (
  id, user_id, owner_id, owner_name, business_name, stall_name, slug, category, region,
  location, phone, whatsapp, email, description, market_meta, logo_url, banner_url,
  is_market_active, is_verified, rating_average, review_count, followers_count
) VALUES (
  '11111111-1111-4111-8111-000000000002', '44444444-4444-4444-8444-000000000002', '44444444-4444-4444-8444-000000000002', 'Amina Beauty Bar',
  'Amina Beauty Bar', 'Amina Beauty Bar', 'amina-beauty', 'beauty-care', 'Jinja',
  'Jinja Main Street', '+256 772 445 901', '+256772445901', 'aminah@quonnect.test', 'Handmade skincare and beauty essentials, whipped in small batches with cold-pressed northern Ugandan shea, coconut oil and nothing you cannot pronounce.',
  '{"initials":"AB","avatarBg":"#8B4A63","banner":"linear-gradient(120deg, #3d1f2d 0%, #8b4a63 55%, #d08a9e 100%)","trustScore":94,"responseRate":96,"shipsNationwide":true,"badges":["Handmade","Cruelty free"],"categories":["beauty-care"],"pickup":true,"boda":true,"joined":"Jul 2021","city":"Jinja"}', NULL, NULL, true, true, 4.8, 862, 2110
) ON CONFLICT (id) DO NOTHING;
UPDATE public.stalls SET name = 'Amina Beauty Bar', tagline = 'Small-batch skincare made with Ugandan shea.', accent_color = '#8B4A63'
WHERE vendor_id = '11111111-1111-4111-8111-000000000002';
INSERT INTO public.vendors (
  id, user_id, owner_id, owner_name, business_name, stall_name, slug, category, region,
  location, phone, whatsapp, email, description, market_meta, logo_url, banner_url,
  is_market_active, is_verified, rating_average, review_count, followers_count
) VALUES (
  '11111111-1111-4111-8111-000000000003', '44444444-4444-4444-8444-000000000003', '44444444-4444-4444-8444-000000000003', 'Kato Textiles & Craft',
  'Kato Textiles & Craft', 'Kato Textiles & Craft', 'kato-textiles', 'home-craft', 'Mbarara',
  'Mbarara Central', '+256 782 990 214', '+256782990214', 'kato@quonnect.test', 'Handwoven textiles, baskets and home craft pieces made with artisan cooperatives across western Uganda. Every purchase pays a maker directly.',
  '{"initials":"KT","avatarBg":"#8A5A2B","banner":"linear-gradient(120deg, #3a2712 0%, #8a5a2b 55%, #c99552 100%)","trustScore":92,"responseRate":91,"shipsNationwide":true,"badges":["Artisan cooperative","Fair trade"],"categories":["home-craft","textiles"],"pickup":true,"boda":false,"joined":"Nov 2021","city":"Mbarara"}', NULL, NULL, true, true, 4.7, 431, 1460
) ON CONFLICT (id) DO NOTHING;
UPDATE public.stalls SET name = 'Kato Textiles & Craft', tagline = 'Woven by hand across western Uganda.', accent_color = '#8A5A2B'
WHERE vendor_id = '11111111-1111-4111-8111-000000000003';
INSERT INTO public.vendors (
  id, user_id, owner_id, owner_name, business_name, stall_name, slug, category, region,
  location, phone, whatsapp, email, description, market_meta, logo_url, banner_url,
  is_market_active, is_verified, rating_average, review_count, followers_count
) VALUES (
  '11111111-1111-4111-8111-000000000004', '44444444-4444-4444-8444-000000000004', '44444444-4444-4444-8444-000000000004', 'Ssemakula Coffee Co.',
  'Ssemakula Coffee Co.', 'Ssemakula Coffee Co.', 'ssemakula-coffee', 'foods-snacks', 'Mbale',
  'Mbale, Eastern Uganda', '+256 701 883 450', '+256701883450', 'ssemakula@quonnect.test', 'Third-generation coffee growers on the slopes of Mount Elgon. We roast every Thursday and ship within 24 hours. Arabica and Robusta, whole bean or ground.',
  '{"initials":"SC","avatarBg":"#5A3A22","banner":"linear-gradient(120deg, #2a1a10 0%, #5a3a22 55%, #a6754a 100%)","trustScore":98,"responseRate":99,"shipsNationwide":true,"badges":["Top Rated Seller","Roasted weekly"],"categories":["foods-snacks"],"pickup":false,"boda":false,"joined":"Feb 2019","city":"Mbale"}', NULL, NULL, true, true, 4.9, 2104, 4830
) ON CONFLICT (id) DO NOTHING;
UPDATE public.stalls SET name = 'Ssemakula Coffee Co.', tagline = 'Single-origin Ugandan coffee, roasted weekly.', accent_color = '#5A3A22'
WHERE vendor_id = '11111111-1111-4111-8111-000000000004';
INSERT INTO public.vendors (
  id, user_id, owner_id, owner_name, business_name, stall_name, slug, category, region,
  location, phone, whatsapp, email, description, market_meta, logo_url, banner_url,
  is_market_active, is_verified, rating_average, review_count, followers_count
) VALUES (
  '11111111-1111-4111-8111-000000000005', '44444444-4444-4444-8444-000000000005', '44444444-4444-4444-8444-000000000005', 'Zuri Shoes & Leather',
  'Zuri Shoes & Leather', 'Zuri Shoes & Leather', 'zuri-leather', 'fashion', 'Kampala',
  'Kampala Road, Kampala', '+256 760 224 118', '+256760224118', 'zuri@quonnect.test', 'Sandals, totes and belts cut and stitched in our Kampala workshop. Full-grain leather, hand-finished edges, repaired free within a year.',
  '{"initials":"ZL","avatarBg":"#6B3F2A","banner":"linear-gradient(120deg, #2b1a12 0%, #6b3f2a 55%, #b47854 100%)","trustScore":90,"responseRate":88,"shipsNationwide":true,"badges":["Free repairs","Made in Kampala"],"categories":["fashion","accessories"],"pickup":true,"boda":true,"joined":"Feb 2022","city":"Kampala"}', NULL, NULL, true, true, 4.6, 389, 980
) ON CONFLICT (id) DO NOTHING;
UPDATE public.stalls SET name = 'Zuri Shoes & Leather', tagline = 'Locally made leather that lasts the distance.', accent_color = '#6B3F2A'
WHERE vendor_id = '11111111-1111-4111-8111-000000000005';
INSERT INTO public.vendors (
  id, user_id, owner_id, owner_name, business_name, stall_name, slug, category, region,
  location, phone, whatsapp, email, description, market_meta, logo_url, banner_url,
  is_market_active, is_verified, rating_average, review_count, followers_count
) VALUES (
  '11111111-1111-4111-8111-000000000006', '44444444-4444-4444-8444-000000000006', '44444444-4444-4444-8444-000000000006', 'Mama Njeri Organics',
  'Mama Njeri Organics', 'Mama Njeri Organics', 'mama-njeri-organics', 'foods-snacks', 'Entebbe',
  'Entebbe Road, Entebbe', '+256 774 552 330', '+256774552330', 'njeri@quonnect.test', 'Organic honey, nut butters, dried fruit and spice blends. No additives, no shortcuts — just food the way our grandmothers made it.',
  '{"initials":"MN","avatarBg":"#5B6B25","banner":"linear-gradient(120deg, #26300f 0%, #5b6b25 55%, #a3b451 100%)","trustScore":93,"responseRate":94,"shipsNationwide":true,"badges":["Certified organic","Women-led"],"categories":["foods-snacks","fresh-produce"],"pickup":true,"boda":true,"joined":"Sep 2020","city":"Entebbe"}', NULL, NULL, true, true, 4.8, 654, 1730
) ON CONFLICT (id) DO NOTHING;
UPDATE public.stalls SET name = 'Mama Njeri Organics', tagline = 'Organic pantry staples from Entebbe.', accent_color = '#5B6B25'
WHERE vendor_id = '11111111-1111-4111-8111-000000000006';
INSERT INTO public.vendors (
  id, user_id, owner_id, owner_name, business_name, stall_name, slug, category, region,
  location, phone, whatsapp, email, description, market_meta, logo_url, banner_url,
  is_market_active, is_verified, rating_average, review_count, followers_count
) VALUES (
  '11111111-1111-4111-8111-000000000007', '44444444-4444-4444-8444-000000000007', '44444444-4444-4444-8444-000000000007', 'TechMart UG',
  'TechMart UG', 'TechMart UG', 'techmart-ug', 'electronics', 'Kampala',
  'Kikuubo Lane, Kampala', '+256 708 665 019', '+256708665019', 'techmart@quonnect.test', 'Refurbished phones, solar kits and accessories. Every device is 42-point tested, IMEI-checked and covered by a six-month in-house warranty.',
  '{"initials":"TM","avatarBg":"#1F3A5F","banner":"linear-gradient(120deg, #101d2e 0%, #1f3a5f 55%, #4a6fa5 100%)","trustScore":87,"responseRate":90,"shipsNationwide":true,"badges":["6-month warranty","IMEI verified"],"categories":["electronics"],"pickup":true,"boda":true,"joined":"Jun 2022","city":"Kampala"}', NULL, NULL, true, true, 4.4, 1120, 2640
) ON CONFLICT (id) DO NOTHING;
UPDATE public.stalls SET name = 'TechMart UG', tagline = 'Verified devices with a 6-month warranty.', accent_color = '#1F3A5F'
WHERE vendor_id = '11111111-1111-4111-8111-000000000007';
INSERT INTO public.vendors (
  id, user_id, owner_id, owner_name, business_name, stall_name, slug, category, region,
  location, phone, whatsapp, email, description, market_meta, logo_url, banner_url,
  is_market_active, is_verified, rating_average, review_count, followers_count
) VALUES (
  '11111111-1111-4111-8111-000000000008', '44444444-4444-4444-8444-000000000008', '44444444-4444-4444-8444-000000000008', 'Crafts of Karamoja',
  'Crafts of Karamoja', 'Crafts of Karamoja', 'crafts-of-karamoja', 'accessories', 'Moroto',
  'Moroto, Karamoja', '+256 785 331 207', '+256785331207', 'karamoja@quonnect.test', 'Beaded jewellery, gourds and woven pieces made by 42 women artisans in Moroto. Each piece carries the name of its maker on a hand-written card.',
  '{"initials":"CK","avatarBg":"#7A3B2E","banner":"linear-gradient(120deg, #34170f 0%, #7a3b2e 55%, #c97a62 100%)","trustScore":91,"responseRate":85,"shipsNationwide":true,"badges":["Women-led","New stall"],"categories":["accessories","home-craft"],"pickup":false,"boda":false,"joined":"Jan 2024","city":"Moroto"}', NULL, NULL, true, true, 4.8, 176, 610
) ON CONFLICT (id) DO NOTHING;
UPDATE public.stalls SET name = 'Crafts of Karamoja', tagline = 'Beadwork with a story from the north-east.', accent_color = '#7A3B2E'
WHERE vendor_id = '11111111-1111-4111-8111-000000000008';

-- ==================================================================
-- 4. Categories
-- ==================================================================
INSERT INTO public.categories (id, slug, name, blurb, sort_order, is_active)
VALUES ('33333333-3333-4333-8333-000000000001', 'fresh-produce', 'Fresh produce', 'Farm-direct fruit & veg', 0, true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.categories (id, slug, name, blurb, sort_order, is_active)
VALUES ('33333333-3333-4333-8333-000000000002', 'fashion', 'Fashion', 'Kitenge, shoes & wear', 1, true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.categories (id, slug, name, blurb, sort_order, is_active)
VALUES ('33333333-3333-4333-8333-000000000003', 'beauty-care', 'Beauty & care', 'Handmade skincare', 2, true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.categories (id, slug, name, blurb, sort_order, is_active)
VALUES ('33333333-3333-4333-8333-000000000004', 'home-craft', 'Home & craft', 'Baskets, décor, art', 3, true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.categories (id, slug, name, blurb, sort_order, is_active)
VALUES ('33333333-3333-4333-8333-000000000005', 'foods-snacks', 'Food & pantry', 'Coffee, honey, snacks', 4, true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.categories (id, slug, name, blurb, sort_order, is_active)
VALUES ('33333333-3333-4333-8333-000000000006', 'accessories', 'Accessories', 'Bags & leather goods', 5, true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.categories (id, slug, name, blurb, sort_order, is_active)
VALUES ('33333333-3333-4333-8333-000000000007', 'textiles', 'Textiles', 'Barkcloth & weaving', 6, true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.categories (id, slug, name, blurb, sort_order, is_active)
VALUES ('33333333-3333-4333-8333-000000000008', 'electronics', 'Electronics', 'Phones & solar', 7, true)
ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 5. Customer profile + addresses
-- ==================================================================
INSERT INTO public.customer_profiles (id, full_name, phone, default_address, city, region)
VALUES ('55555555-5555-4555-8555-555555555555', 'Sarah Namutebi', '+256 772 908 441', 'Plot 14, Kira Road, Kamwokya', 'Kampala', 'Central')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.customer_addresses (id, customer_id, label, recipient, phone, line1, city, region, is_default)
VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-000000000001', '55555555-5555-4555-8555-555555555555', 'Home', 'Sarah Namutebi', '+256 772 908 441', 'Plot 14, Kira Road, Kamwokya', 'Kampala', 'Central', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.customer_addresses (id, customer_id, label, recipient, phone, line1, city, region, is_default)
VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-000000000002', '55555555-5555-4555-8555-555555555555', 'Office', 'Sarah Namutebi', '+256 772 908 441', 'Acacia Avenue, Kololo, 3rd floor', 'Kampala', 'Central', false)
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.customer_addresses (id, customer_id, label, recipient, phone, line1, city, region, is_default)
VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-000000000003', '55555555-5555-4555-8555-555555555555', 'Market Day pickup', 'Sarah Namutebi', '+256 772 908 441', 'Quonnect Market Day, Lugogo Grounds, Stall B12', 'Kampala', 'Central', false)
ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 6. Products
-- ==================================================================
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000001', '33333333-3333-4333-8333-000000000001'::uuid,
  'Sweet Ripe Matooke Bunch', 'Freshly harvested matooke picked this morning from our partner farm in Mukono. Sold per full bunch — roughly 35–45 fingers, perfect for a family meal.', 15000, '/products/p1.jpg',
  ARRAY['/products/p1.jpg']::text[],
  40, true, true, 15, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#E8F0D8","accent":null,"sold":1420,"trending":true,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":8000,"shipping":22000,"shipsFrom":"Kampala","eta":"Same day in Kampala"},"specs":[{"label":"Origin","value":"Mukono, Central Uganda"},{"label":"Harvested","value":"Today"},{"label":"Weight","value":"12–16 kg per bunch"}],"colors":[]}',
  4.9, 218, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-000000000001', '33333333-3333-4333-8333-000000000001'::uuid,
  'Organic Tomatoes (2kg)', 'Vine-ripened organic tomatoes, harvested chemical-free. Firm, sweet and perfect for stews, salads and local sauces.', 6000, '/products/p2.jpg',
  ARRAY['/products/p2.jpg']::text[],
  120, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F6DED8","accent":null,"sold":890,"trending":false,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":6000,"shipping":18000,"shipsFrom":"Kampala","eta":"Same day in Kampala"},"specs":[],"colors":[]}',
  4.8, 143, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000002', '33333333-3333-4333-8333-000000000003'::uuid,
  'Shea & Coconut Body Butter', 'Whipped shea and coconut body butter, handmade in small batches using cold-pressed northern Uganda nilotica shea. 250ml jar.', 22000, '/products/p3.jpg',
  ARRAY['/products/p3.jpg']::text[],
  64, true, true, 20, 'Handmade',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F3E3E8","accent":null,"sold":980,"trending":true,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":5000,"shipping":12000,"shipsFrom":"Jinja","eta":"1–2 days nationwide"},"specs":[{"label":"Size","value":"250ml"},{"label":"Ingredients","value":"Shea, coconut oil, vitamin E"},{"label":"Best for","value":"Dry & sensitive skin"}],"colors":[]}',
  4.9, 312, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000004', '11111111-1111-4111-8111-000000000002', '33333333-3333-4333-8333-000000000003'::uuid,
  'Natural Black Soap Bar', 'Traditional African black soap infused with cocoa pod ash, raw honey and shea butter for gentle cleansing.', 8500, '/products/p4.jpg',
  ARRAY['/products/p4.jpg']::text[],
  150, true, false, 0, 'Handmade',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#EAE4D8","accent":null,"sold":620,"trending":false,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":5000,"shipping":12000,"shipsFrom":"Jinja","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.7, 97, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000005', '11111111-1111-4111-8111-000000000002', '33333333-3333-4333-8333-000000000003'::uuid,
  'Glow Face Oil Duo', 'Two travel-size face oils — marula day glow and baobab night repair. Lightweight, non-comedogenic, hand-poured.', 38000, NULL,
  ARRAY[]::text[],
  28, true, false, 0, 'Handmade',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F6E8D5","accent":null,"sold":210,"trending":false,"acceptsOffers":false,"auction":{"endsAt":1795814188101,"startBid":24000,"currentBid":26500,"bids":7,"minIncrement":1000},"delivery":{"pickup":true,"boda":5000,"shipping":12000,"shipsFrom":"Jinja","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.8, 56, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000006', '11111111-1111-4111-8111-000000000003', '33333333-3333-4333-8333-000000000004'::uuid,
  'Handwoven Raffia Basket', 'Large handwoven raffia storage basket, crafted by artisan cooperatives in Mbarara. Durable, decorative and food-safe.', 35000, '/products/p6.jpg',
  ARRAY['/products/p6.jpg']::text[],
  18, true, true, 10, 'Handmade',
  'UGX', ARRAY['Small','Medium','Large']::text[], '[{"n":"Natural","h":"#D8C79A"},{"n":"Rust","h":"#B5583A"},{"n":"Forest","h":"#3D5C42"}]', 3, 3, '{"bg":"#F0E6D0","accent":null,"sold":760,"trending":true,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":null,"shipping":15000,"shipsFrom":"Mbarara","eta":"2–3 days nationwide"},"specs":[{"label":"Material","value":"Raffia palm"},{"label":"Large size","value":"40cm × 35cm"}],"colors":[{"n":"Natural","h":"#D8C79A"},{"n":"Rust","h":"#B5583A"},{"n":"Forest","h":"#3D5C42"}]}',
  4.8, 164, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000007', '11111111-1111-4111-8111-000000000003', '33333333-3333-4333-8333-000000000007'::uuid,
  'Barkcloth Table Runner', 'Traditional Ugandan barkcloth table runner, naturally harvested from Mutuba trees, dyed with organic pigments and sun-dried.', 28000, '/products/p7.jpg',
  ARRAY['/products/p7.jpg']::text[],
  32, true, false, 0, 'Handmade',
  'UGX', ARRAY['1.5m','2.0m','2.5m']::text[], '[{"n":"Natural","h":"#C8A878"},{"n":"Indigo","h":"#3B4A6B"}]', 3, 3, '{"bg":"#EAE0CC","accent":null,"sold":430,"trending":false,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":null,"shipping":15000,"shipsFrom":"Mbarara","eta":"2–3 days nationwide"},"specs":[],"colors":[{"n":"Natural","h":"#C8A878"},{"n":"Indigo","h":"#3B4A6B"}]}',
  4.7, 88, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000008', '11111111-1111-4111-8111-000000000003', '33333333-3333-4333-8333-000000000004'::uuid,
  'Woven Wall Art Trio', 'A set of three woven wall discs in sand, clay and charcoal. Each piece is one of a kind, made from locally sourced sisal.', 65000, NULL,
  ARRAY[]::text[],
  9, true, false, 0, 'Handmade',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#EFE3D3","accent":null,"sold":120,"trending":false,"acceptsOffers":false,"auction":{"endsAt":1795875388101,"startBid":45000,"currentBid":52000,"bids":12,"minIncrement":2000},"delivery":{"pickup":true,"boda":null,"shipping":18000,"shipsFrom":"Mbarara","eta":"2–3 days nationwide"},"specs":[],"colors":[]}',
  4.9, 34, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000009', '11111111-1111-4111-8111-000000000004', '33333333-3333-4333-8333-000000000005'::uuid,
  'Mount Elgon Arabica — 500g', 'Single-origin washed Arabica from the slopes of Mount Elgon. Notes of blackcurrant, cocoa and brown sugar. Roasted this week.', 32000, '/products/p9.jpg',
  ARRAY['/products/p9.jpg']::text[],
  95, true, true, 15, 'New',
  'UGX', ARRAY['Whole bean','Ground']::text[], '[]', 3, 3, '{"bg":"#E7D9C8","accent":null,"sold":2840,"trending":true,"acceptsOffers":true,"auction":null,"delivery":{"pickup":false,"boda":null,"shipping":9000,"shipsFrom":"Mbale","eta":"1–2 days nationwide"},"specs":[{"label":"Roast","value":"Medium"},{"label":"Altitude","value":"1,700–2,000m"},{"label":"Process","value":"Washed"}],"colors":[]}',
  4.9, 612, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000010', '11111111-1111-4111-8111-000000000004', '33333333-3333-4333-8333-000000000005'::uuid,
  'Robusta Dark Roast — 1kg', 'Bold, full-bodied Ugandan Robusta with a thick crema. Ideal for espresso and milk drinks. Roasted every Thursday.', 58000, NULL,
  ARRAY[]::text[],
  60, true, false, 0, 'New',
  'UGX', ARRAY['Whole bean','Ground']::text[], '[]', 3, 3, '{"bg":"#E4D3C0","accent":null,"sold":1180,"trending":false,"acceptsOffers":true,"auction":null,"delivery":{"pickup":false,"boda":null,"shipping":12000,"shipsFrom":"Mbale","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.8, 287, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000011', '11111111-1111-4111-8111-000000000004', '33333333-3333-4333-8333-000000000005'::uuid,
  'Coffee Lover Gift Box', 'Three 250g single-origin coffees, a hand-thrown tasting cup and a brew guide. The perfect Market Day gift.', 95000, NULL,
  ARRAY[]::text[],
  22, true, true, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#EFE1D0","accent":null,"sold":340,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":false,"boda":null,"shipping":12000,"shipsFrom":"Mbale","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  5, 94, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000012', '11111111-1111-4111-8111-000000000005', '33333333-3333-4333-8333-000000000002'::uuid,
  'Handstitched Leather Sandals', 'Full-grain leather sandals, cut and stitched in our Kampala workshop. Cushioned footbed, hand-finished edges, free repairs within a year.', 72000, '/products/p12.jpg',
  ARRAY['/products/p12.jpg']::text[],
  26, true, false, 0, 'New',
  'UGX', ARRAY['38','39','40','41','42','43','44']::text[], '[{"n":"Tan","h":"#A9744F"},{"n":"Black","h":"#2B2B2B"},{"n":"Oxblood","h":"#6B2F2F"}]', 3, 3, '{"bg":"#EADBCB","accent":null,"sold":410,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":6000,"shipping":14000,"shipsFrom":"Kampala","eta":"1–2 days nationwide"},"specs":[],"colors":[{"n":"Tan","h":"#A9744F"},{"n":"Black","h":"#2B2B2B"},{"n":"Oxblood","h":"#6B2F2F"}]}',
  4.6, 112, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000013', '11111111-1111-4111-8111-000000000005', '33333333-3333-4333-8333-000000000006'::uuid,
  'Everyday Leather Tote', 'A structured tote that fits a 14-inch laptop, made from vegetable-tanned leather. Interior pocket, cotton lining, brass hardware.', 145000, NULL,
  ARRAY[]::text[],
  11, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[{"n":"Cognac","h":"#8B5A33"},{"n":"Black","h":"#262626"}]', 3, 3, '{"bg":"#E6D6C5","accent":null,"sold":180,"trending":false,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":6000,"shipping":14000,"shipsFrom":"Kampala","eta":"1–2 days nationwide"},"specs":[],"colors":[{"n":"Cognac","h":"#8B5A33"},{"n":"Black","h":"#262626"}]}',
  4.7, 61, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000014', '11111111-1111-4111-8111-000000000005', '33333333-3333-4333-8333-000000000006'::uuid,
  'Woven Leather Belt', 'Hand-woven leather belt with a solid brass buckle. Cut to length in-store or shipped ready to wear.', 42000, NULL,
  ARRAY[]::text[],
  44, true, false, 0, 'New',
  'UGX', ARRAY['S','M','L','XL']::text[], '[]', 3, 3, '{"bg":"#EDE2D4","accent":null,"sold":260,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":6000,"shipping":14000,"shipsFrom":"Kampala","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.5, 48, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000015', '11111111-1111-4111-8111-000000000006', '33333333-3333-4333-8333-000000000005'::uuid,
  'Raw Forest Honey — 1L', 'Unfiltered, unheated forest honey harvested by beekeepers in Kayunga. Floral, thick and crystallises naturally — as real honey should.', 28000, '/products/p15.jpg',
  ARRAY['/products/p15.jpg']::text[],
  70, true, true, 20, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F5E2BE","accent":null,"sold":1560,"trending":true,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":5000,"shipping":10000,"shipsFrom":"Entebbe","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.9, 402, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000016', '11111111-1111-4111-8111-000000000006', '33333333-3333-4333-8333-000000000005'::uuid,
  'Naturally Sweetened Dried Mango', 'Slow-dried mango slices with no added sugar or sulphur. Chewy, bright and dangerously snackable. 200g pouch.', 12000, NULL,
  ARRAY[]::text[],
  130, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F7E5C8","accent":null,"sold":940,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":5000,"shipping":10000,"shipsFrom":"Entebbe","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.8, 176, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000017', '11111111-1111-4111-8111-000000000006', '33333333-3333-4333-8333-000000000005'::uuid,
  'Groundnut Butter — 500g', 'Stone-ground groundnuts and a pinch of salt. Nothing else. Great for sauces, smoothies or straight off the spoon.', 16000, NULL,
  ARRAY[]::text[],
  85, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#EDE0CD","accent":null,"sold":680,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":5000,"shipping":10000,"shipsFrom":"Entebbe","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.7, 129, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000018', '11111111-1111-4111-8111-000000000007', '33333333-3333-4333-8333-000000000008'::uuid,
  'iPhone 12 — 128GB (Refurbished)', '42-point tested iPhone 12 in excellent condition. Battery health 90%+, IMEI-checked, six-month in-house warranty and 14-day returns.', 1650000, '/products/p18.jpg',
  ARRAY['/products/p18.jpg']::text[],
  6, true, false, 0, 'Refurbished',
  'UGX', ARRAY[]::text[], '[{"n":"Black","h":"#262626"},{"n":"Blue","h":"#4A6FA5"},{"n":"White","h":"#EDEDED"}]', 3, 3, '{"bg":"#DDE4EC","accent":null,"sold":84,"trending":false,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":8000,"shipping":20000,"shipsFrom":"Kampala","eta":"1–2 days nationwide"},"specs":[{"label":"Storage","value":"128GB"},{"label":"Battery","value":"90%+"},{"label":"Warranty","value":"6 months"}],"colors":[{"n":"Black","h":"#262626"},{"n":"Blue","h":"#4A6FA5"},{"n":"White","h":"#EDEDED"}]}',
  4.4, 39, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000019', '11111111-1111-4111-8111-000000000007', '33333333-3333-4333-8333-000000000008'::uuid,
  'Solar Home Kit — 200W', 'Complete 200W solar kit with panel, inverter, charge controller and two LED bulbs. Ideal for load-shedding backup or upcountry homes.', 890000, NULL,
  ARRAY[]::text[],
  14, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#E4E9D6","accent":null,"sold":52,"trending":false,"acceptsOffers":true,"auction":null,"delivery":{"pickup":true,"boda":15000,"shipping":45000,"shipsFrom":"Kampala","eta":"2–4 days nationwide"},"specs":[],"colors":[]}',
  4.6, 22, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000020', '11111111-1111-4111-8111-000000000007', '33333333-3333-4333-8333-000000000008'::uuid,
  'USB-C Fast Charger 65W', 'Compact 65W GaN charger with two USB-C and one USB-A port. Charges a laptop and phone at the same time.', 85000, NULL,
  ARRAY[]::text[],
  48, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#E2E7EA","accent":null,"sold":310,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":8000,"shipping":20000,"shipsFrom":"Kampala","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.3, 74, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000021', '11111111-1111-4111-8111-000000000008', '33333333-3333-4333-8333-000000000006'::uuid,
  'Karamoja Beaded Necklace', 'Hand-beaded necklace in sunset tones, made by women artisans in Moroto. Each piece takes about three days and comes with its maker''s card.', 45000, '/products/p21.jpg',
  ARRAY['/products/p21.jpg']::text[],
  15, true, true, 12, 'Handmade',
  'UGX', ARRAY[]::text[], '[{"n":"Sunset","h":"#D97742"},{"n":"Earth","h":"#8B5A33"},{"n":"Night","h":"#2F3A4A"}]', 3, 3, '{"bg":"#F4E1D6","accent":null,"sold":94,"trending":false,"acceptsOffers":true,"auction":null,"delivery":{"pickup":false,"boda":null,"shipping":16000,"shipsFrom":"Moroto","eta":"3–5 days nationwide"},"specs":[],"colors":[{"n":"Sunset","h":"#D97742"},{"n":"Earth","h":"#8B5A33"},{"n":"Night","h":"#2F3A4A"}]}',
  4.9, 27, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000022', '11111111-1111-4111-8111-000000000008', '33333333-3333-4333-8333-000000000004'::uuid,
  'Beaded Gourd Set', 'Two decorative gourds wrapped in hand-strung beadwork. A statement shelf piece with real provenance.', 78000, NULL,
  ARRAY[]::text[],
  7, true, false, 0, 'Handmade',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F1E2D2","accent":null,"sold":31,"trending":false,"acceptsOffers":false,"auction":{"endsAt":1795972588101,"startBid":55000,"currentBid":61000,"bids":5,"minIncrement":1000},"delivery":{"pickup":false,"boda":null,"shipping":16000,"shipsFrom":"Moroto","eta":"3–5 days nationwide"},"specs":[],"colors":[]}',
  4.8, 12, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000023', '11111111-1111-4111-8111-000000000001', '33333333-3333-4333-8333-000000000001'::uuid,
  'Farm Egg Tray (30)', 'Free-range eggs from Wakiso, collected this morning. Tray of 30, carefully packed for boda delivery.', 14000, NULL,
  ARRAY[]::text[],
  55, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F3EEE0","accent":null,"sold":1130,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":8000,"shipping":25000,"shipsFrom":"Kampala","eta":"Same day in Kampala"},"specs":[],"colors":[]}',
  4.8, 201, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000024', '11111111-1111-4111-8111-000000000006', '33333333-3333-4333-8333-000000000005'::uuid,
  'Market Day Breakfast Hamper', 'Honey, groundnut butter, dried mango, house granola and fresh eggs — everything for a slow Market Day morning.', 120000, NULL,
  ARRAY[]::text[],
  12, true, true, 10, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F2E7D2","accent":null,"sold":146,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":7000,"shipping":15000,"shipsFrom":"Entebbe","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.9, 47, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000025', '11111111-1111-4111-8111-000000000003', '33333333-3333-4333-8333-000000000004'::uuid,
  'Sisal Market Tote', 'Sturdy woven sisal tote with leather handles. Made to carry a full market run and look good doing it.', 32000, '/products/p25.jpg',
  ARRAY['/products/p25.jpg']::text[],
  24, true, false, 15, 'Handmade',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#EFE7D6","accent":null,"sold":312,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":null,"shipping":15000,"shipsFrom":"Mbarara","eta":"2–3 days nationwide"},"specs":[],"colors":[]}',
  4.7, 58, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000026', '11111111-1111-4111-8111-000000000002', '33333333-3333-4333-8333-000000000003'::uuid,
  'Shea Lip Balm Trio', 'Three tinted shea lip balms — nude, berry and clear. Deeply moisturising, no petroleum.', 18000, NULL,
  ARRAY[]::text[],
  58, true, false, 0, 'Handmade',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#F5E3E6","accent":null,"sold":390,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":5000,"shipping":12000,"shipsFrom":"Jinja","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.8, 83, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000027', '11111111-1111-4111-8111-000000000005', '33333333-3333-4333-8333-000000000006'::uuid,
  'Leather Card Holder', 'Slim four-card holder cut from vegetable-tanned offcuts. Minimal, durable and monogrammable at pickup.', 28000, NULL,
  ARRAY[]::text[],
  36, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#EBDFD0","accent":null,"sold":204,"trending":false,"acceptsOffers":false,"auction":null,"delivery":{"pickup":true,"boda":6000,"shipping":14000,"shipsFrom":"Kampala","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.6, 41, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products (
  id, vendor_id, category_id, name, description, price, photo_url, photo_urls,
  stock, is_active, is_featured, discount_pct, condition, currency, sizes, colors,
  min_stock_alert, low_stock_threshold, market_meta, rating_average, review_count,
  created_at, updated_at
) VALUES (
  '22222222-2222-4222-8222-000000000028', '11111111-1111-4111-8111-000000000004', '33333333-3333-4333-8333-000000000005'::uuid,
  'Cold Brew Concentrate — 1L', 'Slow-steeped for 18 hours, bottled in 1L concentrates. Mix 1:3 with water or milk over ice.', 42000, NULL,
  ARRAY[]::text[],
  30, true, false, 0, 'New',
  'UGX', ARRAY[]::text[], '[]', 3, 3, '{"bg":"#E8D8C6","accent":null,"sold":210,"trending":false,"acceptsOffers":false,"auction":{"endsAt":1795787188101,"startBid":30000,"currentBid":34000,"bids":9,"minIncrement":1000},"delivery":{"pickup":false,"boda":null,"shipping":12000,"shipsFrom":"Mbale","eta":"1–2 days nationwide"},"specs":[],"colors":[]}',
  4.8, 36, now() - interval '30 days', now()
) ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 7. Promotions
-- ==================================================================
INSERT INTO public.promo_codes (id, vendor_id, code, percent, max_discount, min_spend, label)
VALUES ('88888888-8888-4888-8888-000000000001', '11111111-1111-4111-8111-000000000001', 'NAKATO10', 10, 6000, 15000, '10% off Nakato Fresh')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.promo_codes (id, vendor_id, code, percent, max_discount, min_spend, label)
VALUES ('88888888-8888-4888-8888-000000000002', '11111111-1111-4111-8111-000000000002', 'GLOW15', 15, 10000, 20000, '15% off Amina Beauty')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.promo_codes (id, vendor_id, code, percent, max_discount, min_spend, label)
VALUES ('88888888-8888-4888-8888-000000000003', '11111111-1111-4111-8111-000000000004', 'ELGON5', 5, 8000, 30000, '5% off Ssemakula Coffee')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.promo_codes (id, vendor_id, code, percent, max_discount, min_spend, label)
VALUES ('88888888-8888-4888-8888-000000000004', '11111111-1111-4111-8111-000000000006', 'WELCOME', 10, 5000, 12000, '10% off Mama Njeri')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.promo_codes (id, vendor_id, code, percent, max_discount, min_spend, label)
VALUES ('88888888-8888-4888-8888-000000000005', '11111111-1111-4111-8111-000000000003', 'MBARARA12', 12, 9000, 25000, '12% off Kato Textiles')
ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 8. Reviews
-- ==================================================================
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000001', '22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000001',
  '55555555-5555-4555-8555-555555555555', 'Daniel K.', 5, 'Matooke arrived same afternoon, perfectly ripe. The boda rider even called ahead. This is how market shopping should work.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000002', '22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-000000000001',
  '55555555-5555-4555-8555-555555555555', 'Sarah N.', 5, 'Tomatoes were firm and sweet — nothing like the supermarket ones. Ordered three times now.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000003', '22222222-2222-4222-8222-000000000023', '11111111-1111-4111-8111-000000000001',
  '55555555-5555-4555-8555-555555555555', 'Isaac M.', 4, 'Eggs all intact, good packaging. Delivery was 40 minutes late but they messaged to let me know.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000004', '22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000002',
  '55555555-5555-4555-8555-555555555555', 'Blessing A.', 5, 'The body butter melts into my skin and smells incredible. My sister stole my first jar, so I ordered two more.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000005', '22222222-2222-4222-8222-000000000004', '11111111-1111-4111-8111-000000000002',
  '55555555-5555-4555-8555-555555555555', 'Joan T.', 4, 'Great soap, gentle on my skin. Slightly smaller bar than I expected but still worth it.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000006', '22222222-2222-4222-8222-000000000026', '11111111-1111-4111-8111-000000000002',
  '55555555-5555-4555-8555-555555555555', 'Patricia O.', 5, 'The berry tint is perfect for everyday. Packaging is lovely too.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000007', '22222222-2222-4222-8222-000000000006', '11111111-1111-4111-8111-000000000003',
  '55555555-5555-4555-8555-555555555555', 'Moses B.', 5, 'Basket is bigger than the photos suggest and very well made. You can feel the handwork.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000008', '22222222-2222-4222-8222-000000000007', '11111111-1111-4111-8111-000000000003',
  '55555555-5555-4555-8555-555555555555', 'Hannah W.', 4, 'Beautiful barkcloth runner. Colour is a touch deeper than the photo, which I actually prefer.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000009', '22222222-2222-4222-8222-000000000009', '11111111-1111-4111-8111-000000000004',
  '55555555-5555-4555-8555-555555555555', 'Alex R.', 5, 'Best coffee I have bought in Uganda. Roast date was three days before delivery. Genuine specialty quality.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000010', '22222222-2222-4222-8222-000000000010', '11111111-1111-4111-8111-000000000004',
  '55555555-5555-4555-8555-555555555555', 'Grace K.', 5, 'Bold and smooth. We use it in the office espresso machine and everyone noticed the upgrade.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000011', '22222222-2222-4222-8222-000000000012', '11111111-1111-4111-8111-000000000005',
  '55555555-5555-4555-8555-555555555555', 'Tony S.', 4, 'Sandals are solid and comfortable after a day of breaking in. Sizing runs slightly small — order one up.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000012', '22222222-2222-4222-8222-000000000015', '11111111-1111-4111-8111-000000000006',
  '55555555-5555-4555-8555-555555555555', 'Esther L.', 5, 'Real honey — it crystallised after a week, which is exactly what you want. Taste is floral and rich.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000013', '22222222-2222-4222-8222-000000000018', '11111111-1111-4111-8111-000000000007',
  '55555555-5555-4555-8555-555555555555', 'Brian O.', 4, 'Phone came as described with 93% battery. Warranty card included. Would buy again.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.reviews (
  id, product_id, vendor_id, customer_id, author_name, rating, comment, is_verified, created_at, updated_at
) VALUES (
  '77777777-7777-4777-8777-000000000014', '22222222-2222-4222-8222-000000000021', '11111111-1111-4111-8111-000000000008',
  '55555555-5555-4555-8555-555555555555', 'Nakimera J.', 5, 'The maker''s card is such a thoughtful touch. Necklace is even more vibrant in person.', true,
  now() - interval '3 days', now()
) ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 9. Vendor applications + buyer protection claims
-- ==================================================================
INSERT INTO public.vendor_applications (
  id, business_name, owner, phone, city, category, nin_status, payout_method, submitted_at, status, note
) VALUES (
  '99999999-9999-4999-8999-000000000001', 'Nyange Spice House', 'Fatuma Nyange', '+256 772 118 004', 'Kampala',
  'Food & pantry', 'verified', 'MTN MoMo · 0772118004', now() - interval '1 day',
  'pending', NULL
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.vendor_applications (
  id, business_name, owner, phone, city, category, nin_status, payout_method, submitted_at, status, note
) VALUES (
  '99999999-9999-4999-8999-000000000002', 'Boda Boda Spares UG', 'Ronald Ssekandi', '+256 701 445 220', 'Kampala',
  'Electronics', 'pending', 'Bank · Stanbic 903***', now() - interval '1 day',
  'pending', NULL
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.vendor_applications (
  id, business_name, owner, phone, city, category, nin_status, payout_method, submitted_at, status, note
) VALUES (
  '99999999-9999-4999-8999-000000000003', 'Lira Shea Collective', 'Betty Akello', '+256 785 900 341', 'Lira',
  'Beauty & care', 'verified', 'Airtel Money · 0759000341', now() - interval '1 day',
  'pending', NULL
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.claims (
  id, order_id, order_ref, vendor_id, customer_id, buyer_name, reason, detail, amount, status, created_at
) VALUES (
  'aaaaaaaa-aaaa-4aaa-8aaa-000000000001', NULL, 'QM-1042', '11111111-1111-4111-8111-000000000007',
  '55555555-5555-4555-8555-555555555555', 'Brian O.', 'Item not as described', 'Battery health shows 81%, listing said 90%+.', 1650000,
  'reviewing', now() - interval '1 day'
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.claims (
  id, order_id, order_ref, vendor_id, customer_id, buyer_name, reason, detail, amount, status, created_at
) VALUES (
  'aaaaaaaa-aaaa-4aaa-8aaa-000000000002', NULL, 'QM-1038', '11111111-1111-4111-8111-000000000001',
  '55555555-5555-4555-8555-555555555555', 'Aisha K.', 'Order never delivered', 'Marked dispatched 4 days ago, rider number not reachable.', 29000,
  'open', now() - interval '1 day'
) ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 10. Orders + order items (historical seed, stock already committed)
-- ==================================================================
INSERT INTO public.orders (
  id, checkout_id, checkout_ref, order_no, customer_id, vendor_id, status, payment_status,
  payment_method, delivery_method, currency, subtotal, delivery_fee, discount, commission,
  total, payout, delivery_address, buyer_name, buyer_phone, tracking_code, pickup_code,
  escrow_held, stock_committed, paid_at, created_at, updated_at
) VALUES (
  'dddddddd-dddd-4ddd-8ddd-000000000001', 'cccccccc-cccc-4ccc-8ccc-000000000001', 'QM-1042', 'QM-1042-v7', '55555555-5555-4555-8555-555555555555',
  '11111111-1111-4111-8111-000000000007', 'delivered', 'paid',
  'MTN Mobile Money · 0772 908 441', 'boda', 'UGX', 1650000, 8000,
  0, 132000, 1658000, 1526000,
  '{"id":"ad1","label":"Home","recipient":"Sarah Namutebi","phone":"+256 772 908 441","line1":"Plot 14, Kira Road, Kamwokya","city":"Kampala","region":"Central","isDefault":true}', 'Sarah Namutebi', '+256 772 908 441',
  'TRK-88214', NULL, true, true,
  to_timestamp(1795349788),
  to_timestamp(1795349788), now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.order_items (
  id, order_id, vendor_id, product_id, product_name, image_url, qty, unit_price, total, size, color, created_at
) VALUES (
  'eeeeeeee-eeee-4eee-8eee-000000000041', 'dddddddd-dddd-4ddd-8ddd-000000000001', '11111111-1111-4111-8111-000000000007', '22222222-2222-4222-8222-000000000018',
  'iPhone 12 — 128GB (Refurbished)', '/products/p18.jpg', 1, 1650000, 1650000,
  NULL, 'Black', to_timestamp(1795349788)
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.orders (
  id, checkout_id, checkout_ref, order_no, customer_id, vendor_id, status, payment_status,
  payment_method, delivery_method, currency, subtotal, delivery_fee, discount, commission,
  total, payout, delivery_address, buyer_name, buyer_phone, tracking_code, pickup_code,
  escrow_held, stock_committed, paid_at, created_at, updated_at
) VALUES (
  'dddddddd-dddd-4ddd-8ddd-000000000002', 'cccccccc-cccc-4ccc-8ccc-000000000002', 'QM-1029', 'QM-1029-v1', '55555555-5555-4555-8555-555555555555',
  '11111111-1111-4111-8111-000000000001', 'completed', 'paid',
  'MTN Mobile Money · 0772 908 441', 'boda', 'UGX', 36000, 8000,
  0, 2880, 44000, 41120,
  '{"id":"ad1","label":"Home","recipient":"Sarah Namutebi","phone":"+256 772 908 441","line1":"Plot 14, Kira Road, Kamwokya","city":"Kampala","region":"Central","isDefault":true}', 'Sarah Namutebi', '+256 772 908 441',
  'TRK-77120', NULL, false, true,
  to_timestamp(1794744988),
  to_timestamp(1794744988), now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.order_items (
  id, order_id, vendor_id, product_id, product_name, image_url, qty, unit_price, total, size, color, created_at
) VALUES (
  'eeeeeeee-eeee-4eee-8eee-000000000141', 'dddddddd-dddd-4ddd-8ddd-000000000002', '11111111-1111-4111-8111-000000000001', '22222222-2222-4222-8222-000000000001',
  'Sweet Ripe Matooke Bunch', '/products/p1.jpg', 2, 15000, 30000,
  NULL, NULL, to_timestamp(1794744988)
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.order_items (
  id, order_id, vendor_id, product_id, product_name, image_url, qty, unit_price, total, size, color, created_at
) VALUES (
  'eeeeeeee-eeee-4eee-8eee-000000000142', 'dddddddd-dddd-4ddd-8ddd-000000000002', '11111111-1111-4111-8111-000000000001', '22222222-2222-4222-8222-000000000002',
  'Organic Tomatoes (2kg)', '/products/p2.jpg', 1, 6000, 6000,
  NULL, NULL, to_timestamp(1794744988)
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.orders (
  id, checkout_id, checkout_ref, order_no, customer_id, vendor_id, status, payment_status,
  payment_method, delivery_method, currency, subtotal, delivery_fee, discount, commission,
  total, payout, delivery_address, buyer_name, buyer_phone, tracking_code, pickup_code,
  escrow_held, stock_committed, paid_at, created_at, updated_at
) VALUES (
  'dddddddd-dddd-4ddd-8ddd-000000000003', 'cccccccc-cccc-4ccc-8ccc-000000000003', 'QM-1038', 'QM-1038-v1', '55555555-5555-4555-8555-555555555555',
  '11111111-1111-4111-8111-000000000001', 'dispatched', 'paid',
  'Airtel Money · 0752 118 903', 'pickup', 'UGX', 28000, 8000,
  0, 2240, 36000, 33760,
  '{"id":"ad3","label":"Market Day pickup","recipient":"Sarah Namutebi","phone":"+256 772 908 441","line1":"Quonnect Market Day, Lugogo Grounds, Stall B12","city":"Kampala","region":"Central"}', 'Sarah Namutebi', '+256 772 908 441',
  NULL, 'QM-PICK-4412', true, true,
  to_timestamp(1795522588),
  to_timestamp(1795522588), now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.order_items (
  id, order_id, vendor_id, product_id, product_name, image_url, qty, unit_price, total, size, color, created_at
) VALUES (
  'eeeeeeee-eeee-4eee-8eee-000000000241', 'dddddddd-dddd-4ddd-8ddd-000000000003', '11111111-1111-4111-8111-000000000001', '22222222-2222-4222-8222-000000000023',
  'Farm Egg Tray (30)', NULL, 2, 14000, 28000,
  NULL, NULL, to_timestamp(1795522588)
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.orders (
  id, checkout_id, checkout_ref, order_no, customer_id, vendor_id, status, payment_status,
  payment_method, delivery_method, currency, subtotal, delivery_fee, discount, commission,
  total, payout, delivery_address, buyer_name, buyer_phone, tracking_code, pickup_code,
  escrow_held, stock_committed, paid_at, created_at, updated_at
) VALUES (
  'dddddddd-dddd-4ddd-8ddd-000000000004', 'cccccccc-cccc-4ccc-8ccc-000000000003', 'QM-1038', 'QM-1038-v2', '55555555-5555-4555-8555-555555555555',
  '11111111-1111-4111-8111-000000000002', 'processing', 'paid',
  'Airtel Money · 0752 118 903', 'pickup', 'UGX', 22000, 5000,
  0, 1760, 27000, 25240,
  '{"id":"ad3","label":"Market Day pickup","recipient":"Sarah Namutebi","phone":"+256 772 908 441","line1":"Quonnect Market Day, Lugogo Grounds, Stall B12","city":"Kampala","region":"Central"}', 'Sarah Namutebi', '+256 772 908 441',
  NULL, 'QM-PICK-4412', true, true,
  to_timestamp(1795522588),
  to_timestamp(1795522588), now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.order_items (
  id, order_id, vendor_id, product_id, product_name, image_url, qty, unit_price, total, size, color, created_at
) VALUES (
  'eeeeeeee-eeee-4eee-8eee-000000000241', 'dddddddd-dddd-4ddd-8ddd-000000000004', '11111111-1111-4111-8111-000000000002', '22222222-2222-4222-8222-000000000003',
  'Shea & Coconut Body Butter', '/products/p3.jpg', 1, 22000, 22000,
  NULL, NULL, to_timestamp(1795522588)
) ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 11. Conversations + messages
-- ==================================================================
INSERT INTO public.conversations (id, customer_id, vendor_id, subject)
VALUES ('ffffffff-ffff-4fff-8fff-000000000001', '55555555-5555-4555-8555-555555555555', '11111111-1111-4111-8111-000000000001', 'Marketplace chat')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.conversations (id, customer_id, vendor_id, subject)
VALUES ('ffffffff-ffff-4fff-8fff-000000000002', '55555555-5555-4555-8555-555555555555', '11111111-1111-4111-8111-000000000003', 'Marketplace chat')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.messages (id, conversation_id, sender_id, sender_role, body, read_at, created_at)
VALUES (
  'abababab-abab-4aba-8aba-000000000001', 'ffffffff-ffff-4fff-8fff-000000000001', '55555555-5555-4555-8555-555555555555', 'customer', 'Hi! Can I collect the eggs at Market Day instead of boda delivery?',
  to_timestamp(1795684588),
  to_timestamp(1795684588)
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.messages (id, conversation_id, sender_id, sender_role, body, read_at, created_at)
VALUES (
  'abababab-abab-4aba-8aba-000000000002', 'ffffffff-ffff-4fff-8fff-000000000001', '44444444-4444-4444-8444-000000000001', 'vendor', 'Of course. Choose Market Day Pickup at checkout and we''ll hold them at Stall B12 until 6pm.',
  to_timestamp(1795688188),
  to_timestamp(1795688188)
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.messages (id, conversation_id, sender_id, sender_role, body, read_at, created_at)
VALUES (
  'abababab-abab-4aba-8aba-000000000003', 'ffffffff-ffff-4fff-8fff-000000000001', '55555555-5555-4555-8555-555555555555', 'customer', 'Perfect, just placed it. Thank you!',
  to_timestamp(1795691788),
  to_timestamp(1795691788)
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.messages (id, conversation_id, sender_id, sender_role, body, read_at, created_at)
VALUES (
  'abababab-abab-4aba-8aba-000000000004', 'ffffffff-ffff-4fff-8fff-000000000001', '55555555-5555-4555-8555-555555555555', 'customer', 'Hi, can I add a second bunch to my Market Day pickup order?',
  NULL,
  to_timestamp(1795779508)
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.messages (id, conversation_id, sender_id, sender_role, body, read_at, created_at)
VALUES (
  'abababab-abab-4aba-8aba-000000000005', 'ffffffff-ffff-4fff-8fff-000000000002', '55555555-5555-4555-8555-555555555555', 'customer', 'Is the large basket available in forest green?',
  NULL,
  to_timestamp(1795756588)
) ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 12. Notifications
-- ==================================================================
INSERT INTO public.notifications (id, user_id, title, body, kind, read_at, created_at)
VALUES ('acacacac-acac-4aca-8aca-000000000001', '55555555-5555-4555-8555-555555555555', 'Your escrow is still protecting you', 'Order QM-1042 was delivered. Confirm everything is okay to release UGX 1,526,000 to TechMart UG.', 'order',
  NULL, to_timestamp(1795695388))
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.notifications (id, user_id, title, body, kind, read_at, created_at)
VALUES ('acacacac-acac-4aca-8aca-000000000002', '55555555-5555-4555-8555-555555555555', 'Offer received on Handwoven Raffia Basket', 'A buyer offered UGX 30,000. Respond from your seller hub.', 'offer',
  NULL, to_timestamp(1795763788))
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.notifications (id, user_id, title, body, kind, read_at, created_at)
VALUES ('acacacac-acac-4aca-8aca-000000000003', '55555555-5555-4555-8555-555555555555', 'Market Day starts Saturday, 8:00 AM', '8 stalls are setting up at Lugogo Grounds. Pre-order now and collect with your QR code.', 'system',
  NULL, to_timestamp(1795608988))
ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 13. Offers + auction bids (current negotiation screen)
-- ==================================================================
INSERT INTO public.offers (
  id, product_id, vendor_id, customer_id, buyer_name, amount, list_price, message, status, created_at, updated_at
) VALUES (
  'adadadad-adad-4ada-8ada-000000000001', '22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000001', '55555555-5555-4555-8555-555555555555',
  'Daniel K.', 12000, 15000, 'Could you do 12k if I take two bunches and collect at Market Day?',
  'pending', to_timestamp(1795779268), now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.offers (
  id, product_id, vendor_id, customer_id, buyer_name, amount, list_price, message, status, created_at, updated_at
) VALUES (
  'adadadad-adad-4ada-8ada-000000000002', '22222222-2222-4222-8222-000000000006', '11111111-1111-4111-8111-000000000003', '55555555-5555-4555-8555-555555555555',
  'Sarah N.', 30000, 35000, 'Would you take 30k if I collect at Market Day pickup?',
  'pending', to_timestamp(1795780348), now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.offers (
  id, product_id, vendor_id, customer_id, buyer_name, amount, list_price, message, status, created_at, updated_at
) VALUES (
  'adadadad-adad-4ada-8ada-000000000003', '22222222-2222-4222-8222-000000000013', '11111111-1111-4111-8111-000000000005', '55555555-5555-4555-8555-555555555555',
  'Daniel K.', 120000, 145000, NULL,
  'pending', to_timestamp(1795763788), now()
) ON CONFLICT (id) DO NOTHING;
INSERT INTO public.offers (
  id, product_id, vendor_id, customer_id, buyer_name, amount, list_price, message, status, created_at, updated_at
) VALUES (
  'adadadad-adad-4ada-8ada-000000000004', '22222222-2222-4222-8222-000000000018', '11111111-1111-4111-8111-000000000007', '55555555-5555-4555-8555-555555555555',
  'Brian O.', 1500000, 1650000, 'Cash on pickup at Kikuubo today.',
  'pending', to_timestamp(1795776388), now()
) ON CONFLICT (id) DO NOTHING;

-- ==================================================================
-- 14. Saved products + followed stall (demo account state)
-- ==================================================================
INSERT INTO public.watchlist_items (id, customer_id, product_id) VALUES
  ('aeaeaeae-aeae-4eae-8eae-000000000001', '55555555-5555-4555-8555-555555555555', '22222222-2222-4222-8222-000000000006'),
  ('aeaeaeae-aeae-4eae-8eae-000000000002', '55555555-5555-4555-8555-555555555555', '22222222-2222-4222-8222-000000000009')
ON CONFLICT DO NOTHING;

INSERT INTO public.vendor_follows (id, customer_id, vendor_id) VALUES
  ('afafafaf-afaf-4faf-8faf-000000000001', '55555555-5555-4555-8555-555555555555', '11111111-1111-4111-8111-000000000001')
ON CONFLICT DO NOTHING;

COMMIT;
