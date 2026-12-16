-- Sample prices in Rs. Check them against your shop and edit in the Stock tab.
alter table products add column if not exists name_ur text, add column if not exists aliases text;
insert into products(name,name_ur,aliases,cost,price,stock)
select v.* from (values
('Peanut Pik packet','پی نٹ پک','peanut pick, pinat pik',18,20,48),
('Sooper biscuit','سوپر بسکٹ','super biscuit',27,30,60),
('Lays chips small','لیز چپس','lays, chips',45,50,40),
('Kurkure','کرکرے','kurkury',27,30,40),
('Slanty','سلانٹی','slanti',17,20,40),
('Candy','ٹافی','toffee, goli',4,5,200),
('Tapal Danedar 95g','ٹپال دانے دار','chai patti, tapal',240,270,20),
('Sugar 1kg','چینی','cheeni, chini',155,170,50),
('Atta 10kg','آٹا دس کلو','aata 10 kilo',1250,1350,15),
('Rice 1kg','چاول','chawal',300,340,30),
('Daal chana 1kg','دال چنا','chane ki daal',300,340,20),
('Cooking oil 1L','کوکنگ آئل','tel, oil',520,560,24),
('Ghee 1kg','گھی','ghi',540,580,20),
('Eggs (each)','انڈہ','anda, anday',28,32,120),
('Bread','ڈبل روٹی','double roti',140,160,15),
('Salt 800g','نمک','namak',50,60,30),
('Surf Excel 500g','سرف','surf, washing powder',280,310,20),
('Lux soap','لکس صابن','sabun',110,125,36),
('Shampoo sachet','شیمپو','shampu',8,10,150),
('Mineral water 1.5L','پانی کی بوتل','pani',75,90,36)
) as v(name,name_ur,aliases,cost,price,stock)
where not exists (select 1 from products p where lower(p.name)=lower(v.name));
notify pgrst, 'reload schema';
