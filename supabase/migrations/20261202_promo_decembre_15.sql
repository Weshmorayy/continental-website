-- Offre de décembre Continental : -15 % sur tout le catalogue du 2 au 15 décembre 2026.
-- Auto-expirante et pilotable depuis /admin (colonne `site_settings.promo`).

alter table public.site_settings
  add column if not exists promo jsonb default '{}'::jsonb;

update public.site_settings
set promo = jsonb_build_object(
  'enabled', true,
  'label', 'Offre de décembre',
  'discountPercent', 15,
  'startsAt', '2026-12-02T00:00:00Z',
  'endsAt', '2026-12-15T23:59:59Z',
  'ribbonText', 'Offre de décembre : -15 % sur tout le catalogue du 2 au 15 décembre'
)
where id = 1 and (promo is null or promo = '{}'::jsonb);

create or replace function public.create_order(
  p_items              jsonb,
  p_customer_name      text,
  p_customer_phone     text,
  p_customer_email     text default null,
  p_customer_address   text default null,
  p_shipping_zone_id   uuid default null,
  p_payment_method     text default 'whatsapp',
  p_notes              text default null,
  p_honeypot           text default null
)
returns table (
  ref_command    text,
  public_token   uuid,
  subtotal       numeric,
  shipping_cost  numeric,
  total_amount   numeric
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name          text;
  v_phone         text;
  v_email         text;
  v_address       text;
  v_notes         text;
  v_payment       text;
  v_item          jsonb;
  v_slug          text;
  v_key           text;
  v_variant_id    text;
  v_qty           int;
  v_product       public.products%rowtype;
  v_price         numeric;
  v_label         text;
  v_line          jsonb;
  v_lines         jsonb := '[]'::jsonb;
  v_subtotal      numeric := 0;
  v_any_free      boolean := false;
  v_zone          public.shipping_zones%rowtype;
  v_has_zone      boolean := false;
  v_zone_name     text := null;
  v_shipping      numeric := 0;
  v_delivery      jsonb;
  v_free_all      boolean := false;
  v_free_from     numeric := 0;
  v_ref           text;
  v_token         uuid;
  v_new_id        uuid;
  v_recent        int;
  v_attempt       int;
  v_promo         jsonb;
  v_promo_enabled boolean := true;
  v_promo_pct     numeric := 15;
  v_promo_start   timestamptz := '2026-12-02T00:00:00Z'::timestamptz;
  v_promo_end     timestamptz := '2026-12-15T23:59:59Z'::timestamptz;
  v_promo_active  boolean := false;
begin
  select coalesce(promo, '{}'::jsonb) into v_promo
    from public.site_settings where id = 1;

  if v_promo is not null and v_promo <> '{}'::jsonb then
    v_promo_enabled := coalesce((v_promo->>'enabled')::boolean, true);
    v_promo_pct := coalesce((v_promo->>'discountPercent')::numeric, 15);
    if coalesce(v_promo->>'startsAt', '') <> '' then
      v_promo_start := (v_promo->>'startsAt')::timestamptz;
    end if;
    if coalesce(v_promo->>'endsAt', '') <> '' then
      v_promo_end := (v_promo->>'endsAt')::timestamptz;
    end if;
  end if;

  v_promo_active := v_promo_enabled
    and v_promo_pct > 0
    and v_promo_pct <= 90
    and now() >= v_promo_start
    and now() <= v_promo_end;
  if nullif(btrim(coalesce(p_honeypot, '')), '') is not null then
    raise exception 'COMMANDE_REFUSEE';
  end if;

  v_name := btrim(coalesce(p_customer_name, ''));
  if length(v_name) < 2 then
    raise exception 'NOM_REQUIS';
  end if;
  if length(v_name) > 80 then
    v_name := left(v_name, 80);
  end if;

  v_phone := regexp_replace(coalesce(p_customer_phone, ''), '[^0-9+]', '', 'g');
  if length(v_phone) < 9 or length(v_phone) > 16 then
    raise exception 'TELEPHONE_INVALIDE';
  end if;

  v_email := nullif(btrim(coalesce(p_customer_email, '')), '');
  if v_email is not null then
    if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
      raise exception 'EMAIL_INVALIDE';
    end if;
    v_email := left(v_email, 120);
  end if;

  v_address := nullif(left(btrim(coalesce(p_customer_address, '')), 300), '');
  v_notes   := nullif(left(btrim(coalesce(p_notes, '')), 500), '');

  v_payment := case
    when p_payment_method in ('whatsapp', 'cash', 'wave', 'orange_money')
      then p_payment_method
    else 'whatsapp'
  end;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'PANIER_VIDE';
  end if;
  if jsonb_array_length(p_items) > 20 then
    raise exception 'PANIER_TROP_GRAND';
  end if;

  select count(*) into v_recent
    from public.orders o
   where o.customer_phone = v_phone
     and o.created_at > now() - interval '30 minutes';
  if v_recent >= 5 then
    raise exception 'TROP_DE_COMMANDES';
  end if;

  select o.ref_command, o.public_token, o.subtotal, o.shipping_cost
    into v_ref, v_token, v_subtotal, v_shipping
    from public.orders o
   where o.customer_phone = v_phone
     and o.created_at > now() - interval '3 minutes'
     and (select jsonb_agg(
                   jsonb_build_object(
                     's', x->>'slug',
                     'k', coalesce(nullif(x->>'key', ''), x->>'slug'),
                     'q', x->>'quantity'
                   )
                   order by x->>'slug', coalesce(nullif(x->>'key', ''), x->>'slug')
                 )
            from jsonb_array_elements(o.items) x)
         is not distinct from
         (select jsonb_agg(
                   jsonb_build_object(
                     's', coalesce(y->>'slug', y->>'productId'),
                     'k', coalesce(nullif(y->>'key', ''), coalesce(y->>'slug', y->>'productId')),
                     'q', y->>'quantity'
                   )
                   order by coalesce(y->>'slug', y->>'productId'),
                            coalesce(nullif(y->>'key', ''), coalesce(y->>'slug', y->>'productId'))
                 )
            from jsonb_array_elements(p_items) y)
   order by o.created_at desc
   limit 1;
  if found then
    return query select v_ref, v_token, v_subtotal, v_shipping, v_subtotal + v_shipping;
    return;
  end if;

  v_subtotal := 0;
  v_shipping := 0;

  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'LIGNE_INVALIDE';
    end if;

    v_slug := nullif(btrim(coalesce(v_item->>'slug', v_item->>'productId', '')), '');
    if v_slug is null then
      raise exception 'LIGNE_SANS_PRODUIT';
    end if;

    if coalesce(v_item->>'quantity', '') !~ '^[0-9]{1,2}$' then
      raise exception 'QUANTITE_INVALIDE';
    end if;
    v_qty := greatest(1, least(20, (v_item->>'quantity')::int));

    select * into v_product
      from public.products p
     where p.slug = v_slug
     limit 1;
    if not found then
      raise exception 'PRODUIT_INTROUVABLE';
    end if;
    if not coalesce(v_product.is_active, true) then
      raise exception 'PRODUIT_INDISPONIBLE';
    end if;
    if coalesce(v_product.in_stock, true) is not true then
      raise exception 'PRODUIT_INDISPONIBLE';
    end if;

    v_key := nullif(btrim(coalesce(v_item->>'key', '')), '');
    v_variant_id := null;
    if v_key is not null and position('::' in v_key) > 0 then
      v_variant_id := nullif(substr(v_key, position('::' in v_key) + 2), '');
    elsif v_key is not null and v_key <> v_slug then
      v_variant_id := v_key;
    end if;

    v_price := coalesce(v_product.price, 0);
    v_label := v_product.name;

    if v_variant_id is not null and jsonb_typeof(coalesce(v_product.variants, '[]'::jsonb)) = 'array' then
      select
        coalesce((elem->>'price')::numeric, v_product.price, 0),
        nullif(btrim(coalesce(elem->>'label', '')), '')
        into v_price, v_label
        from jsonb_array_elements(v_product.variants) elem
       where elem->>'id' = v_variant_id
       limit 1;
      if not found then
        raise exception 'VARIANTE_INTROUVABLE';
      end if;
      if v_label is not null and v_label <> '' then
        v_label := v_product.name || ' — ' || v_label;
      else
        v_label := v_product.name;
      end if;
    end if;

    if v_promo_active and v_price > 0 then
      v_price := round(v_price * (1 - v_promo_pct / 100.0));
    end if;

    if coalesce(v_product.free_delivery, false) then
      v_any_free := true;
    end if;

    v_subtotal := v_subtotal + (v_price * v_qty);

    v_line := jsonb_build_object(
      'productId', v_product.slug,
      'slug',      v_product.slug,
      'key',       coalesce(v_key, v_product.slug),
      'name',      v_label,
      'ref',       v_product.ref_,
      'price',     v_price,
      'quantity',  v_qty,
      'image',     v_product.image
    );
    if v_variant_id is not null then
      v_line := v_line || jsonb_build_object('variantId', v_variant_id);
    end if;

    v_lines := v_lines || jsonb_build_array(v_line);
  end loop;

  if p_shipping_zone_id is not null then
    select * into v_zone from public.shipping_zones z where z.id = p_shipping_zone_id;
    if not found then
      raise exception 'ZONE_INTROUVABLE';
    end if;
    v_has_zone  := true;
    v_zone_name := v_zone.name;
    v_shipping  := coalesce(v_zone.price, 0);
  end if;

  select coalesce(delivery, '{}'::jsonb) into v_delivery
    from public.site_settings where id = 1;

  v_free_all  := coalesce(v_delivery->>'freeForAll', 'false') in ('true', 't', '1', 'yes');
  v_free_from := case
    when coalesce(v_delivery->>'freeFrom', '') ~ '^[0-9]+(\.[0-9]+)?$'
      then (v_delivery->>'freeFrom')::numeric
    else 0
  end;

  if v_free_all or v_any_free then
    v_shipping := 0;
  elsif v_free_from > 0 and v_subtotal >= v_free_from then
    v_shipping := 0;
  end if;

  for v_attempt in 1..5 loop
    v_ref := 'CNT-' || to_char(now(), 'YYYY') || '-' ||
             upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
    begin
      insert into public.orders (
        ref_command, customer_name, customer_phone, customer_email,
        customer_address, shipping_zone_id, shipping_zone_name,
        shipping_cost, subtotal, total_amount, items,
        payment_method, payment_status, order_status, notes
      ) values (
        v_ref, v_name, v_phone, v_email,
        v_address, p_shipping_zone_id, v_zone_name,
        v_shipping, v_subtotal, v_subtotal + v_shipping, v_lines,
        v_payment, 'pending', 'new', v_notes
      )
      returning id into v_new_id;
      exit;
    exception when unique_violation then
      v_new_id := null;
    end;
  end loop;

  if v_new_id is null then
    raise exception 'COMMANDE_NON_ENREGISTREE';
  end if;

  select o.public_token into v_token from public.orders o where o.id = v_new_id;

  return query select v_ref, v_token, v_subtotal, v_shipping, v_subtotal + v_shipping;
end;
$$;

revoke all on function public.create_order(jsonb, text, text, text, text, uuid, text, text, text) from public;
grant execute on function public.create_order(jsonb, text, text, text, text, uuid, text, text, text) to anon, authenticated;
