create table if not exists suppliers(id serial primary key, name text not null, phone text, delivery_days int not null default 2 check(delivery_days>=0));
alter table products add column if not exists min_stock int not null default 5, add column if not exists barcode text,
  add column if not exists supplier_id int references suppliers(id), add column if not exists active boolean not null default true;
alter table log add column if not exists customer text;
alter table suppliers enable row level security;
grant select, insert on suppliers to anon;
grant usage on all sequences in schema public to anon;
drop policy if exists demo on suppliers;
create policy demo on suppliers for all to anon using (true) with check (true);

create or replace function confirm_tx(req uuid, items jsonb) returns void language plpgsql as $$
declare i jsonb; p products; t text; q int; amt numeric; who text;
begin
  insert into requests values(req);
  for i in select * from jsonb_array_elements(items) loop
    t := i->>'type'; q := (i->>'qty')::int; who := nullif(trim(i->>'customer'),'');
    if who is not null then who := coalesce((select name from customers where lower(name)=lower(who) limit 1), who); end if;
    if t in ('credit','payment','loan') and who is null then raise exception 'Customer name missing'; end if;
    if t in ('sale','purchase','credit') then
      select * into p from products where id=(i->>'product_id')::int and active for update;
      if p.id is null or q is null or q<=0 then raise exception 'Invalid product or quantity'; end if;
      amt := q * coalesce((i->>'price')::numeric, case when t='purchase' then p.cost else p.price end);
      if amt<0 then raise exception 'Invalid price'; end if;
      if t<>'purchase' and p.stock<q then raise exception 'Not enough stock for %', p.name; end if;
      update products set stock = stock + case when t='purchase' then q else -q end,
        cost = case when t='purchase' then amt/q else cost end where id=p.id;
      insert into log(type,product_id,label,qty,total,cost,customer) values(t,p.id,p.name,q,amt,case when t='purchase' then amt else q*p.cost end,who);
    elsif t in ('expense','payment','loan') then
      amt := (i->>'amount')::numeric;
      if amt is null or amt<=0 then raise exception 'Invalid amount'; end if;
      if t='payment' and amt > coalesce((select balance from customers where name=who),0) then raise exception '% does not owe that much', who; end if;
      insert into log(type,label,total,customer) values(t,coalesce(who,i->>'note','Expense'),amt,who);
    else raise exception 'Unknown type'; end if;
    if t in ('credit','payment','loan') then
      insert into customers(name) values(who) on conflict do nothing;
      update customers set balance = balance + case when t='payment' then -amt else amt end where name=who;
    end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
