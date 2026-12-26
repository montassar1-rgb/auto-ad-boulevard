CREATE OR REPLACE FUNCTION public.sync_service_listing_provider()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.service_listings
     SET provider_name = NEW.display_name,
         provider_type = CASE WHEN NEW.account_type = 'service_pro' THEN 'professionnel' ELSE 'particulier' END
   WHERE user_id = NEW.id;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER profiles_sync_service_listing_provider
AFTER UPDATE OF display_name, account_type ON public.profiles
FOR EACH ROW
WHEN (OLD.display_name IS DISTINCT FROM NEW.display_name OR OLD.account_type IS DISTINCT FROM NEW.account_type)
EXECUTE FUNCTION public.sync_service_listing_provider();