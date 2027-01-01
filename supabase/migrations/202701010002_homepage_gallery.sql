create table if not exists public.homepage_gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.homepage_gallery enable row level security;
create policy "Published gallery visible to everyone" on public.homepage_gallery
  for select using (is_published or public.is_super_admin());
create policy "Super admins manage gallery" on public.homepage_gallery
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
grant select on public.homepage_gallery to anon, authenticated;
grant insert, update, delete on public.homepage_gallery to authenticated;

insert into public.homepage_gallery (image_url, title, description, sort_order)
select '/carousel-img/' || n || '.jpeg', titles[n], descriptions[n], n
from (select array[
  'A moment before the Kaaba', 'A shared moment in Makkah', 'The Kaaba, close at heart',
  'A quiet pause in the Haram', 'Pilgrims gathered in prayer', 'Together on the journey',
  'The wide horizon at Arafat', 'A welcome in Madinah', 'Travel with confidence',
  'A night beneath the minarets', 'A memory to carry home', 'The details all around us', 'A moment of gratitude'
] as titles, array[
  'Standing together in the Haram, close to the heart of the pilgrimage.',
  'The sacred courtyard brings pilgrims from every place into one journey.',
  'A personal memory framed by the beauty and scale of Masjid al-Haram.',
  'Space to take in the moment and reflect on the journey.',
  'The movement, light, and spirit of Makkah after sunset.',
  'Romfawz pilgrims sharing a meaningful moment beside the Kaaba.',
  'A day of reflection beneath the open sky on the Hajj journey.',
  'A peaceful stop together as the journey continues beyond Makkah.',
  'Thoughtful Hajj and Umrah guidance from Romfawz Travels and Tours.',
  'The Haram glowing after dark, with pilgrims moving through the courtyard.',
  'A pilgrim pauses for a photograph with the Kaaba in view.',
  'Take a closer look at the light and craftsmanship of the sacred mosque.',
  'Personal memories made along a journey of faith.'
] as descriptions) seed cross join generate_series(1, 13) n
where not exists (select 1 from public.homepage_gallery);
