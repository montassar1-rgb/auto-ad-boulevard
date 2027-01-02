DROP POLICY IF EXISTS "Professionals upload own logos" ON storage.objects;
CREATE POLICY "Professionals upload own logos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'professional-logos'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1 FROM public.profiles p
       WHERE p.id = (SELECT auth.uid()) AND p.account_type IN ('garage', 'service_pro')
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.suspended_accounts s WHERE s.user_id = (SELECT auth.uid())
    )
  );