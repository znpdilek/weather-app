-- favorites güvenlik kurallarını iki mevcut kullanıcıyla dener.
-- Sondaki "raise exception" bilinçlidir: sonucu yazar ve bütün değişiklikleri geri alır.
do $$
declare
  a uuid; b uuid; n int; r text := '';
begin
  select id into a from auth.users order by created_at limit 1;
  select id into b from auth.users order by created_at offset 1 limit 1;
  if b is null then raise exception 'Test için en az iki kullanıcı gerekli'; end if;
  delete from public.favorites where user_id in (a, b);

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  insert into public.favorites (name, country, lat, lon) values ('Test', 'TR', 41.01, 28.95);
  select count(*) into n from public.favorites;
  r := r || ' kendi_gorur=' || (n = 1);

  begin
    insert into public.favorites (name, lat, lon) values ('Test', 41.01, 28.95);
    r := r || ' tekrar_engeli=false';
  exception when unique_violation then r := r || ' tekrar_engeli=true'; end;

  begin
    insert into public.favorites (user_id, name, lat, lon) values (b, 'Test', 1, 1);
    r := r || ' baskasina_ekleyemez=false';
  exception when insufficient_privilege then r := r || ' baskasina_ekleyemez=true'; end;

  begin
    update public.favorites set name = 'x';
    r := r || ' guncelleyemez=false';
  exception when insufficient_privilege then r := r || ' guncelleyemez=true'; end;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.favorites;
  r := r || ' baskasininkini_gormez=' || (n = 0);
  delete from public.favorites;
  get diagnostics n = row_count;
  r := r || ' baskasininkini_silemez=' || (n = 0);

  set local role anon;
  begin
    perform 1 from public.favorites;
    r := r || ' misafir_erisemez=false';
  exception when insufficient_privilege then r := r || ' misafir_erisemez=true'; end;

  raise exception 'SONUC:%', r;
end $$;
