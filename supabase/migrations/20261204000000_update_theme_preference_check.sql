-- Migration: Update profiles_theme_preference_check, column default, and handle_new_user trigger
-- Allows standard modes ('light', 'dark', 'system') alongside all legacy and named themes.

-- 1. Ensure existing rows satisfy the updated constraint before recreating it
update public.profiles
set theme_preference = case
    when theme_preference in (
        'light',
        'dark',
        'system',
        'default',
        'stone',
        'monsoon-garden',
        'monsoon-night',
        'monsoon',
        'crimson-cream',
        'crimson-dark',
        'crimson-light',
        'spatial-glass',
        'risograph',
        'nordic',
        'nordic-ceramic',
        'tui',
        'terminal',
        'tactile'
    ) then theme_preference
    else 'light'
end
where theme_preference is null
   or theme_preference not in (
       'light',
       'dark',
       'system',
       'default',
       'stone',
       'monsoon-garden',
       'monsoon-night',
       'monsoon',
       'crimson-cream',
       'crimson-dark',
       'crimson-light',
       'spatial-glass',
       'risograph',
       'nordic',
       'nordic-ceramic',
       'tui',
       'terminal',
       'tactile'
   );

-- 2. Drop and recreate profiles_theme_preference_check on public.profiles
alter table public.profiles
    drop constraint if exists profiles_theme_preference_check;

alter table public.profiles
    add constraint profiles_theme_preference_check
    check (
        theme_preference in (
            'light',
            'dark',
            'system',
            'default',
            'stone',
            'monsoon-garden',
            'monsoon-night',
            'monsoon',
            'crimson-cream',
            'crimson-dark',
            'crimson-light',
            'spatial-glass',
            'risograph',
            'nordic',
            'nordic-ceramic',
            'tui',
            'terminal',
            'tactile'
        )
    );

-- 3. Ensure column default is 'light'
alter table public.profiles
    alter column theme_preference set default 'light';

-- 4. Update handle_new_user() trigger to insert 'light' instead of hardcoded legacy theme strings
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    default_name text;
begin
    default_name := coalesce(
        new.raw_user_meta_data->>'full_name',
        new.raw_user_meta_data->>'name',
        split_part(new.email, '@', 1),
        'Student'
    );

    insert into public.profiles (
        id, display_name, theme_preference, currency_symbol, monthly_allowance_target
    ) values (
        new.id, default_name, 'light', '₹', 0.00
    )
    on conflict (id) do update set
        display_name = coalesce(public.profiles.display_name, excluded.display_name);

    return new;
end;
$$;
