ALTER POLICY "Admins can add new car versions" ON public.new_car_versions
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
ALTER POLICY "Admins can edit new car versions" ON public.new_car_versions
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
ALTER POLICY "Admins can delete new car versions" ON public.new_car_versions
  USING ((select public.has_role((select auth.uid()), 'admin')));