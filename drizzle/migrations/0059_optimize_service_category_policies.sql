ALTER POLICY "Admins can add service categories"
ON public.service_categories
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

ALTER POLICY "Admins can delete service categories"
ON public.service_categories
USING ((select public.has_role((select auth.uid()), 'admin')));