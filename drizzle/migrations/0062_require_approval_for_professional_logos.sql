-- A self-declared professional must be approved by the administrator before storing a logo.
ALTER POLICY "Professionals upload own logos" ON storage.objects
  WITH CHECK (
    bucket_id = 'professional-logos'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (SELECT 1 FROM public.profiles p
                 WHERE p.id = (SELECT auth.uid()) AND p.account_type = 'garage')
    AND EXISTS (SELECT 1 FROM public.approved_professionals a
                 WHERE a.user_id = (SELECT auth.uid()))
    AND NOT EXISTS (SELECT 1 FROM public.suspended_accounts s
                     WHERE s.user_id = (SELECT auth.uid()))
  );