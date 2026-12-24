CREATE OR REPLACE FUNCTION public.admin_set_listing_promotion(_listing_id uuid, _kind text, _days integer)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Réservé à l''administrateur' USING ERRCODE = '42501';
  END IF;
  IF _kind NOT IN ('featured','urgent') OR _days IS NULL OR _days < 0 OR _days > 90 THEN
    RAISE EXCEPTION 'Mise en avant invalide' USING ERRCODE = '22023';
  END IF;
  -- Days are added to a promotion still running, or counted from now otherwise; zero removes it.
  IF _kind = 'featured' THEN
    UPDATE public.listings SET featured_until = CASE WHEN _days = 0 THEN NULL
      ELSE GREATEST(COALESCE(featured_until, now()), now()) + make_interval(days => _days) END
    WHERE id = _listing_id;
  ELSE
    UPDATE public.listings SET urgent_until = CASE WHEN _days = 0 THEN NULL
      ELSE GREATEST(COALESCE(urgent_until, now()), now()) + make_interval(days => _days) END
    WHERE id = _listing_id;
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Annonce introuvable' USING ERRCODE = 'P0002'; END IF;
  DELETE FROM public.listing_promotion_requests WHERE listing_id = _listing_id AND kind = _kind;
END;
$$;