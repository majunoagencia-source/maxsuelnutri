insert into public.user_roles (user_id, role)
values ('3da1fc86-ac47-4642-83de-95780f6929ca', 'admin'::public.app_role)
on conflict (user_id, role) do nothing;