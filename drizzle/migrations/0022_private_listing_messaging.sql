CREATE TABLE public.conversations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 listing_id uuid REFERENCES public.listings(id) ON DELETE SET NULL,
 buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 buyer_name text NOT NULL,
 seller_name text NOT NULL,
 listing_title text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(listing_id,buyer_id),
 CONSTRAINT conversations_distinct_participants CHECK (buyer_id <> seller_id)
);
CREATE INDEX conversations_listing_idx ON public.conversations(listing_id);
CREATE INDEX conversations_buyer_idx ON public.conversations(buyer_id,updated_at DESC,id);
CREATE INDEX conversations_seller_idx ON public.conversations(seller_id,updated_at DESC,id);
GRANT SELECT ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read conversations" ON public.conversations FOR SELECT TO authenticated USING (buyer_id = (select auth.uid()) OR seller_id = (select auth.uid()));
CREATE TABLE public.messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
 sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 body text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT messages_body_length CHECK (char_length(btrim(body)) BETWEEN 1 AND 3000)
);
CREATE INDEX messages_conversation_idx ON public.messages(conversation_id,created_at DESC,id);
CREATE INDEX messages_sender_idx ON public.messages(sender_id);
GRANT SELECT ON public.messages TO authenticated;
GRANT INSERT(conversation_id,sender_id,body) ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read messages" ON public.messages FOR SELECT TO authenticated USING (conversation_id IN (SELECT id FROM public.conversations WHERE buyer_id=(select auth.uid()) OR seller_id=(select auth.uid())));
CREATE POLICY "Participants send own messages" ON public.messages FOR INSERT TO authenticated WITH CHECK (sender_id=(select auth.uid()) AND conversation_id IN (SELECT id FROM public.conversations WHERE buyer_id=(select auth.uid()) OR seller_id=(select auth.uid())));
CREATE FUNCTION public.start_listing_conversation(_listing_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE l public.listings; p public.profiles; result uuid; uid uuid := auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 SELECT * INTO p FROM public.profiles WHERE id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'Complétez votre compte avant de contacter le vendeur'; END IF;
 SELECT * INTO l FROM public.listings WHERE id=_listing_id AND status='active';
 IF NOT FOUND THEN RAISE EXCEPTION 'Cette annonce n’est plus en ligne'; END IF;
 IF l.user_id=uid THEN RAISE EXCEPTION 'Vous ne pouvez pas vous contacter vous-même'; END IF;
 IF EXISTS(SELECT 1 FROM public.suspended_accounts WHERE user_id IN(uid,l.user_id)) THEN RAISE EXCEPTION 'La messagerie est indisponible pour ce compte'; END IF;
 INSERT INTO public.conversations(listing_id,buyer_id,seller_id,buyer_name,seller_name,listing_title)
 VALUES(l.id,uid,l.user_id,p.display_name,l.seller_name,l.title)
 ON CONFLICT(listing_id,buyer_id) DO NOTHING RETURNING id INTO result;
 IF result IS NULL THEN SELECT id INTO result FROM public.conversations WHERE listing_id=l.id AND buyer_id=uid; END IF;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.start_listing_conversation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_listing_conversation(uuid) TO authenticated;
CREATE FUNCTION public.validate_private_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.conversations;
BEGIN
 SELECT * INTO c FROM public.conversations WHERE id=NEW.conversation_id;
 IF NOT FOUND OR NEW.sender_id NOT IN(c.buyer_id,c.seller_id) THEN RAISE EXCEPTION 'Conversation inaccessible'; END IF;
 IF EXISTS(SELECT 1 FROM public.suspended_accounts WHERE user_id IN(c.buyer_id,c.seller_id)) THEN RAISE EXCEPTION 'La messagerie est indisponible pour ce compte'; END IF;
 NEW.body:=btrim(NEW.body);
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.validate_private_message() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER validate_private_message BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.validate_private_message();
CREATE FUNCTION public.touch_message_conversation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN UPDATE public.conversations SET updated_at=now() WHERE id=NEW.conversation_id; RETURN NEW; END; $$;
REVOKE ALL ON FUNCTION public.touch_message_conversation() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER touch_message_conversation AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.touch_message_conversation();
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;