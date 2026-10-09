-- ====================================================================
-- AKURE HANDICONNECT - PRODUCTION-READY SUPABASE SECURITY MIGRATION
-- File: supabase_security_migration.sql
-- Description: Least-privilege base table access, secure views, immutable triggers,
--              concurrency-safe quote status RPC, and strict grant auditing.
-- DO NOT EXECUTE UNTIL REVIEWED AND EXPLICITLY APPROVED.
-- ====================================================================

-- --------------------------------------------------------------------
-- STEP 1: DYNAMIC CLEANUP OF ALL EXISTING POLICIES ON EXPOSED TABLES
-- --------------------------------------------------------------------
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN (
        SELECT policyname, tablename 
        FROM pg_policies 
        WHERE schemaname = 'public' 
          AND tablename IN ('profiles', 'artisans', 'tasks', 'quotes')
    ) LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP;
END $$;

-- --------------------------------------------------------------------
-- STEP 2: SCHEMA CONSTRAINTS (TASKS CLIENT_ID & ARTISANS FOREIGN KEYS)
-- --------------------------------------------------------------------

-- Add client_id column to tasks table if missing
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Note: Legacy tasks with client_id IS NULL are intentionally NOT backfilled using phone matching.
-- They remain unassigned and immutable to client accounts until manually reconciled by an administrator.

-- Ensure artisans table has foreign key constraint to auth.users
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'artisans_id_fkey' AND table_name = 'artisans'
    ) THEN
        ALTER TABLE public.artisans
        ADD CONSTRAINT artisans_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- --------------------------------------------------------------------
-- STEP 3: SECURE TRIGGERS FOR ROLE & IMMUTABLE FIELD PROTECTION
-- --------------------------------------------------------------------

-- Function & Trigger: Protect Profile fields (role, id)
CREATE OR REPLACE FUNCTION public.protect_profile_immutable_fields()
RETURNS TRIGGER AS $$
BEGIN
    IF (auth.jwt() ->> 'role' IS DISTINCT FROM 'service_role') THEN
        IF TG_OP = 'INSERT' THEN
            IF NEW.role IS DISTINCT FROM 'client' AND NEW.role IS DISTINCT FROM 'artisan' THEN
                NEW.role := 'client';
            END IF;
        ELSIF TG_OP = 'UPDATE' THEN
            IF (NEW.role IS DISTINCT FROM OLD.role) THEN
                RAISE EXCEPTION 'Security Policy: Modifying user role is restricted to administrative processes.';
            END IF;
            IF (NEW.id IS DISTINCT FROM OLD.id) THEN
                RAISE EXCEPTION 'Security Policy: Modifying profile user ID is not permitted.';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_protect_profile_immutable_fields ON public.profiles;
CREATE TRIGGER tr_protect_profile_immutable_fields
    BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_profile_immutable_fields();

-- Function & Trigger: Protect Artisan verification, rating, and ID fields
CREATE OR REPLACE FUNCTION public.protect_artisan_immutable_fields()
RETURNS TRIGGER AS $$
BEGIN
    IF (auth.jwt() ->> 'role' IS DISTINCT FROM 'service_role') THEN
        IF TG_OP = 'INSERT' THEN
            NEW.is_verified := false;
            NEW.badge := 'Registered Pro';
            NEW.rating := 5.00;
            NEW.reviews_count := 0;
            NEW.completed_jobs := 0;
        ELSIF TG_OP = 'UPDATE' THEN
            IF (NEW.is_verified IS DISTINCT FROM OLD.is_verified) THEN
                NEW.is_verified := OLD.is_verified;
            END IF;
            IF (NEW.badge IS DISTINCT FROM OLD.badge) THEN
                NEW.badge := OLD.badge;
            END IF;
            IF (NEW.rating IS DISTINCT FROM OLD.rating) THEN
                NEW.rating := OLD.rating;
            END IF;
            IF (NEW.reviews_count IS DISTINCT FROM OLD.reviews_count) THEN
                NEW.reviews_count := OLD.reviews_count;
            END IF;
            IF (NEW.completed_jobs IS DISTINCT FROM OLD.completed_jobs) THEN
                NEW.completed_jobs := OLD.completed_jobs;
            END IF;
            IF (NEW.id IS DISTINCT FROM OLD.id) THEN
                RAISE EXCEPTION 'Security Policy: Modifying artisan user ID is not permitted.';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_protect_artisan_immutable_fields ON public.artisans;
CREATE TRIGGER tr_protect_artisan_immutable_fields
    BEFORE INSERT OR UPDATE ON public.artisans
    FOR EACH ROW EXECUTE FUNCTION public.protect_artisan_immutable_fields();

-- Function & Trigger: Protect Task ownership immutable field (client_id)
CREATE OR REPLACE FUNCTION public.protect_task_immutable_fields()
RETURNS TRIGGER AS $$
BEGIN
    IF (auth.jwt() ->> 'role' IS DISTINCT FROM 'service_role') THEN
        IF (NEW.client_id IS DISTINCT FROM OLD.client_id) THEN
            RAISE EXCEPTION 'Security Policy: Modifying task client_id ownership is not permitted.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_protect_task_immutable_fields ON public.tasks;
CREATE TRIGGER tr_protect_task_immutable_fields
    BEFORE UPDATE ON public.tasks
    FOR EACH ROW EXECUTE FUNCTION public.protect_task_immutable_fields();

-- Function & Trigger: Protect Quote artisan_id, task_id, AND status immutability
-- Direct table modification of status by artisans is BLOCKED. Status changes must use update_quote_status RPC!
CREATE OR REPLACE FUNCTION public.protect_quote_immutable_fields()
RETURNS TRIGGER AS $$
BEGIN
    IF (auth.jwt() ->> 'role' IS DISTINCT FROM 'service_role') THEN
        IF (NEW.artisan_id IS DISTINCT FROM OLD.artisan_id) THEN
            RAISE EXCEPTION 'Security Policy: Modifying quote artisan_id ownership is not permitted.';
        END IF;
        IF (NEW.task_id IS DISTINCT FROM OLD.task_id) THEN
            RAISE EXCEPTION 'Security Policy: Modifying quote task_id association is not permitted.';
        END IF;
        IF (NEW.status IS DISTINCT FROM OLD.status) THEN
            RAISE EXCEPTION 'Security Policy: Direct modification of quote status is not permitted. Status changes must use update_quote_status RPC.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS tr_protect_quote_immutable_fields ON public.quotes;
CREATE TRIGGER tr_protect_quote_immutable_fields
    BEFORE UPDATE ON public.quotes
    FOR EACH ROW EXECUTE FUNCTION public.protect_quote_immutable_fields();

-- --------------------------------------------------------------------
-- STEP 4: HARDENED RPC FUNCTION FOR QUOTE STATUS MANAGEMENT
-- Strict status transition validation, concurrency row locking, and conflict prevention
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_quote_status(p_quote_id UUID, p_status TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    v_task_id UUID;
    v_task_client_id UUID;
    v_current_quote_status TEXT;
    v_task_status TEXT;
BEGIN
    -- Validate allowed status values
    IF p_status NOT IN ('Accepted', 'Rejected', 'Pending') THEN
        RAISE EXCEPTION 'Invalid status transition: % is not a valid quote status.', p_status;
    END IF;

    -- Lock quote record for update
    SELECT q.task_id, q.status INTO v_task_id, v_current_quote_status
    FROM public.quotes q
    WHERE q.id = p_quote_id
    FOR UPDATE;

    IF v_task_id IS NULL THEN
        RAISE EXCEPTION 'Quote record not found: %', p_quote_id;
    END IF;

    -- Enforce valid status transition: Only Pending quotes can be Accepted or Rejected
    IF v_current_quote_status IS DISTINCT FROM 'Pending' AND p_status <> v_current_quote_status THEN
        RAISE EXCEPTION 'Invalid status transition: Cannot change status of a quote that is already %.', v_current_quote_status;
    END IF;

    -- Lock associated task record for update
    SELECT t.client_id, t.status INTO v_task_client_id, v_task_status
    FROM public.tasks t
    WHERE t.id = v_task_id
    FOR UPDATE;

    -- Authorization check: Caller MUST be the task owner
    IF v_task_client_id IS NULL OR v_task_client_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'Unauthorized: Only the authenticated owner of this task can update quote status.';
    END IF;

    -- Prevent modifying quote status on closed or completed tasks
    IF v_task_status = 'Completed' THEN
        RAISE EXCEPTION 'Task is already completed and cannot accept quote status modifications.';
    END IF;

    -- Execute quote status update safely via internal SECURITY DEFINER function context
    UPDATE public.quotes
    SET status = p_status
    WHERE id = p_quote_id;

    -- When a quote is Accepted: update task status to 'In Progress' and reject all competing pending quotes
    IF p_status = 'Accepted' THEN
        UPDATE public.tasks
        SET status = 'In Progress'
        WHERE id = v_task_id;

        UPDATE public.quotes
        SET status = 'Rejected'
        WHERE task_id = v_task_id AND id <> p_quote_id AND status = 'Pending';
    END IF;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.update_quote_status(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_quote_status(UUID, TEXT) TO authenticated;

-- --------------------------------------------------------------------
-- STEP 5: ENABLE RLS ON ALL BASE TABLES
-- --------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artisans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- STEP 6: SECURE PUBLIC VIEWS FOR SENSITIVE DATA EXCLUSION
-- --------------------------------------------------------------------

-- Public View for Artisans Directory (Excludes phone, whatsapp)
CREATE OR REPLACE VIEW public.public_artisans 
WITH (security_invoker = false) AS
SELECT 
    id,
    name,
    business_name,
    category,
    category_name,
    rating,
    reviews_count,
    completed_jobs,
    badge,
    is_verified,
    experience_years,
    starting_rate,
    districts,
    avatar,
    bio,
    response_time,
    created_at
FROM public.artisans
WHERE is_verified = true;

-- Public View for Job Postings (Excludes client_phone)
CREATE OR REPLACE VIEW public.public_tasks 
WITH (security_invoker = false) AS
SELECT 
    id,
    title,
    category,
    district,
    budget_min,
    budget_max,
    description,
    status,
    offers_count,
    created_at
FROM public.tasks
WHERE status = 'Open';

-- Authenticated View for Public Profiles
CREATE OR REPLACE VIEW public.public_profiles 
WITH (security_invoker = false) AS
SELECT id, full_name, district
FROM public.profiles;

-- --------------------------------------------------------------------
-- STEP 7: BASE TABLE PERMISSION & GRANT AUDIT
-- Revoke direct anon access to base tables containing sensitive contact data
-- --------------------------------------------------------------------
REVOKE SELECT ON public.artisans FROM public, anon;
REVOKE SELECT ON public.tasks FROM public, anon;
REVOKE SELECT ON public.profiles FROM public, anon;

GRANT SELECT ON public.public_artisans TO public, anon, authenticated;
GRANT SELECT ON public.public_tasks TO public, anon, authenticated;
GRANT SELECT ON public.public_profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.artisans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quotes TO authenticated;

-- --------------------------------------------------------------------
-- STEP 8: LEAST-PRIVILEGE BASE TABLE ROW LEVEL SECURITY POLICIES
-- --------------------------------------------------------------------

-- PROFILES POLICIES
CREATE POLICY "Users can select own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ARTISANS BASE TABLE POLICIES
CREATE POLICY "Artisans can view own profile or verified listings" ON public.artisans FOR SELECT TO authenticated USING (is_verified = true OR auth.uid() = id);
CREATE POLICY "Artisans can insert own listing" ON public.artisans FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Artisans can update own listing" ON public.artisans FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- TASKS BASE TABLE POLICIES
CREATE POLICY "Authenticated users can view open tasks or own tasks" ON public.tasks FOR SELECT TO authenticated USING (status = 'Open' OR auth.uid() = client_id);
CREATE POLICY "Authenticated users can create tasks" ON public.tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL AND client_id = auth.uid());
CREATE POLICY "Clients can update own tasks" ON public.tasks FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL AND auth.uid() = client_id) WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = client_id);
CREATE POLICY "Clients can delete own tasks" ON public.tasks FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL AND auth.uid() = client_id);

-- QUOTES BASE TABLE POLICIES
CREATE POLICY "Quotes viewable by quote author or task client owner" ON public.quotes FOR SELECT TO authenticated USING (
    auth.uid() = artisan_id OR EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = quotes.task_id AND t.client_id = auth.uid())
);
CREATE POLICY "Artisans can submit quotes on open tasks" ON public.quotes FOR INSERT TO authenticated WITH CHECK (
    auth.uid() IS NOT NULL AND artisan_id = auth.uid() AND EXISTS (SELECT 1 FROM public.artisans a WHERE a.id = auth.uid()) AND EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_id AND t.status = 'Open')
);
CREATE POLICY "Artisans can update own pending quotes" ON public.quotes FOR UPDATE TO authenticated USING (auth.uid() = artisan_id AND status = 'Pending') WITH CHECK (auth.uid() = artisan_id);
CREATE POLICY "Artisans can delete own quotes" ON public.quotes FOR DELETE TO authenticated USING (auth.uid() = artisan_id);

-- ====================================================================
-- END OF MIGRATION SCRIPT
-- ====================================================================
