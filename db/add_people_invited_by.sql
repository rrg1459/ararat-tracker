-- Permite indicar qué persona invitó a cada nuevo registro.
alter table public.people
  add column if not exists invited_by_id uuid;

alter table public.people
  drop constraint if exists people_invited_by_id_fkey;

alter table public.people
  add constraint people_invited_by_id_fkey
  foreign key (invited_by_id)
  references public.people(id);
