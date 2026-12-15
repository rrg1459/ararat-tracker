-- Registra qué usuario autenticado cargó cada persona.
alter table public.people
  add column if not exists loaded_by uuid;

alter table public.people
  drop constraint if exists people_loaded_by_fkey;

alter table public.people
  add constraint people_loaded_by_fkey
  foreign key (loaded_by)
  references auth.users(id);

-- Retroalimentación solicitada: asigna el ID a las personas existentes sin responsable.
update public.people
set loaded_by = '178773e4-75e9-4ae7-bf67-00a038cada8a'
where loaded_by is null;

-- Los registros creados desde la aplicación envían loaded_by explícitamente.
-- Si se hacen inserciones directas sin este campo, usa el usuario autenticado:
alter table public.people
  alter column loaded_by set default auth.uid();
