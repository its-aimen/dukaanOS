create table products(id serial primary key, name text not null, stock int not null default 0 check(stock>=0), cost numeric not null, price numeric not null);
create table customers(name text primary key, balance numeric not null default 0 check(balance>=0));
create table log(id serial primary key, type text not null, product_id int references products(id), label text, qty int, total numeric not null, cost numeric not null default 0, at timestamptz default now());
create table requests(id uuid primary key);
alter table products enable row level security; alter table customers enable row level security;
alter table log enable row level security; alter table requests enable row level security;

-- one transaction: everything saves or nothing does
create function confirm_tx(req uuid, items jsonb) returns void language plpgsql as $$
declare i jsonb; p products; t text; q int; amt numeric; who text;
begin
  insert into requests values(req); -- fails on a repeated submit
  for i in select * from jsonb_array_elements(items) loop
    t := i->>'type'; q := (i->>'qty')::int; who := i->>'customer';
    if t in ('sale','purchase','credit') then
      select * into p from products where id=(i->>'product_id')::int for update;
      if p.id is null or q is null or q<=0 then raise exception 'Invalid product or quantity'; end if;
      amt := q * coalesce((i->>'price')::numeric, case when t='purchase' then p.cost else p.price end);
      if t<>'purchase' and p.stock<q then raise exception 'Not enough stock for %', p.name; end if;
      update products set stock = stock + case when t='purchase' then q else -q end,
        cost = case when t='purchase' then amt/q else cost end where id=p.id;
      insert into log(type,product_id,label,qty,total,cost) values(t,p.id,p.name,q,amt,case when t='purchase' then amt else q*p.cost end);
    elsif t in ('expense','payment') then
      amt := (i->>'amount')::numeric;
      if amt is null or amt<=0 then raise exception 'Invalid amount'; end if;
      insert into log(type,label,total) values(t,coalesce(who,i->>'note'),amt);
    else raise exception 'Unknown type'; end if;
    if t in ('credit','payment') then
      if coalesce(who,'')='' then raise exception 'Customer name missing'; end if;
      insert into customers(name) values(who) on conflict do nothing;
      update customers set balance = balance + case when t='credit' then amt else -amt end where name=who;
    end if;
  end loop;
end $$;

insert into products(name,stock,cost,price) values ('Milk 500ml',40,95,110),('Milk 1 litre',30,180,205),('Cold drink 1.5L',12,160,190),('Biscuits',60,25,30),('Atta 5kg',18,720,800);
