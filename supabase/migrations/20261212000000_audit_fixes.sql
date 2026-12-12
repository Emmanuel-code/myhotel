-- Audit fixes 2026-12-12
-- 1. bookings.payment_status was used by the app but never existed:
--    front-desk "mark paid" silently failed. Add it, default unpaid.
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid';
ALTER TABLE public.bookings ALTER COLUMN status SET DEFAULT 'pending';

-- 2. event_inquiries was used by the Events page but had no table:
--    every live inquiry insert failed. Create it with RLS.
CREATE TABLE IF NOT EXISTS public.event_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  guest_name TEXT, guest_email TEXT, guest_phone TEXT,
  event_type TEXT, preferred_date DATE, estimated_guests INTEGER,
  message TEXT, status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.event_inquiries TO authenticated;
GRANT ALL ON public.event_inquiries TO service_role;
ALTER TABLE public.event_inquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "events_guest_insert" ON public.event_inquiries;
CREATE POLICY "events_guest_insert" ON public.event_inquiries
  FOR INSERT TO authenticated WITH CHECK (user_id IS NULL OR auth.uid() = user_id);
DROP POLICY IF EXISTS "events_staff_read" ON public.event_inquiries;
CREATE POLICY "events_staff_read" ON public.event_inquiries
  FOR SELECT TO authenticated USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'owner') OR public.has_role(auth.uid(), 'gm')
    OR public.has_role(auth.uid(), 'front_desk') OR public.has_role(auth.uid(), 'marketing'));
DROP POLICY IF EXISTS "events_staff_write" ON public.event_inquiries;
CREATE POLICY "events_staff_write" ON public.event_inquiries
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'owner') OR public.has_role(auth.uid(), 'gm')
    OR public.has_role(auth.uid(), 'front_desk') OR public.has_role(auth.uid(), 'marketing'));

-- 3. Booking insert guard: a guest cannot self-confirm or self-mark paid,
--    and nonsense bookings are rejected. Staff/service role unaffected.
CREATE OR REPLACE FUNCTION public.guard_booking_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() = 'authenticated' AND NOT (
    public.has_role(auth.uid(), 'owner') OR public.has_role(auth.uid(), 'gm')
    OR public.has_role(auth.uid(), 'front_desk')) THEN
    NEW.status := 'pending';
    NEW.payment_status := 'unpaid';
  END IF;
  IF NEW.check_out <= NEW.check_in THEN RAISE EXCEPTION 'check_out must be after check_in'; END IF;
  IF NEW.guests < 1 OR NEW.guests > 20 THEN RAISE EXCEPTION 'guests out of range'; END IF;
  IF NEW.total < 0 OR NEW.room_total < 0 OR NEW.extras_total < 0 OR NEW.taxes < 0 THEN
    RAISE EXCEPTION 'amounts cannot be negative';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_booking_insert ON public.bookings;
CREATE TRIGGER trg_guard_booking_insert BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_booking_insert();

-- 4. Guests also cannot flip payment_status on update.
DROP POLICY IF EXISTS "bookings_update_own" ON public.bookings;
CREATE POLICY "bookings_update_own" ON public.bookings
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id AND (
      public.has_role(auth.uid(), 'owner') OR public.has_role(auth.uid(), 'gm')
      OR public.has_role(auth.uid(), 'front_desk')
      OR (total = (SELECT b.total FROM public.bookings b WHERE b.id = bookings.id)
          AND payment_status = (SELECT b.payment_status FROM public.bookings b WHERE b.id = bookings.id)
          AND status IN ((SELECT b.status FROM public.bookings b WHERE b.id = bookings.id), 'cancelled'))
    ));
