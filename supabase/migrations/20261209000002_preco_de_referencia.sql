-- O Auchan mostra o preço de referência (PVPR) ao lado do preço com desconto.
alter table public.store_products add column last_list_price numeric;
alter table public.price_history add column list_price numeric;
