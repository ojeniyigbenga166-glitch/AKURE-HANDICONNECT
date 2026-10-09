-- ====================================================================
-- AKURE HANDICONNECT - DATABASE SECURITY & SCHEMA VERIFICATION SUITE
-- File: supabase_security_tests.sql
-- Description: Pure PL/pgSQL database assertion suite for testing RPC functions,
--              triggers, public view column exclusions, and RLS grants.
-- DO NOT EXECUTE IN PRODUCTION DATASETS. RUN ONLY IN STAGING / DEV.
-- ====================================================================

CREATE TEMP TABLE IF NOT EXISTS db_security_test_results (
    test_id INT,
    test_name TEXT,
    category TEXT,
    expected_outcome TEXT,
    actual_outcome TEXT,
    status TEXT
);
DELETE FROM db_security_test_results;

DO $$
DECLARE
    v_error_caught BOOLEAN;
    v_res BOOLEAN;
    v_view_has_phone BOOLEAN := FALSE;
    v_view_has_client_phone BOOLEAN := FALSE;
BEGIN

    -- TEST 1: Public Artisans View Sensitive Field Exclusion (Phone/WhatsApp)
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'public_artisans' AND column_name IN ('phone', 'whatsapp')
    ) INTO v_view_has_phone;
    INSERT INTO db_security_test_results VALUES (1, 'Public Artisans View Column Sanitization', 'Data Privacy', 'Phone/WhatsApp excluded from view', CASE WHEN v_view_has_phone THEN 'Phone/WhatsApp Exposed' ELSE 'Phone/WhatsApp Excluded' END, CASE WHEN NOT v_view_has_phone THEN 'PASS' ELSE 'FAIL' END);

    -- TEST 2: Public Tasks View Sensitive Field Exclusion (client_phone)
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'public_tasks' AND column_name = 'client_phone'
    ) INTO v_view_has_client_phone;
    INSERT INTO db_security_test_results VALUES (2, 'Public Tasks View Column Sanitization', 'Data Privacy', 'client_phone excluded from view', CASE WHEN v_view_has_client_phone THEN 'client_phone Exposed' ELSE 'client_phone Excluded' END, CASE WHEN NOT v_view_has_client_phone THEN 'PASS' ELSE 'FAIL' END);

    -- TEST 3: RPC update_quote_status Input Validation
    v_error_caught := FALSE;
    BEGIN PERFORM public.update_quote_status('00000000-0000-0000-0000-000000000000', 'MaliciousStatus'); EXCEPTION WHEN OTHERS THEN v_error_caught := TRUE; END;
    INSERT INTO db_security_test_results VALUES (3, 'Quote Status RPC Input Validation', 'RPC Security', 'Exception on invalid status', CASE WHEN v_error_caught THEN 'Exception Caught' ELSE 'No Exception Raised' END, CASE WHEN v_error_caught THEN 'PASS' ELSE 'FAIL' END);

    -- TEST 4: RPC update_quote_status Owner Authorization Check
    v_error_caught := FALSE;
    BEGIN
        PERFORM set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-999999999999", "role": "authenticated"}', true);
        PERFORM public.update_quote_status('00000000-0000-0000-0000-000000000000', 'Accepted');
    EXCEPTION WHEN OTHERS THEN v_error_caught := TRUE; END;
    INSERT INTO db_security_test_results VALUES (4, 'Quote Status RPC Owner Authorization', 'RPC Security', 'Exception when caller is not task owner', CASE WHEN v_error_caught THEN 'Exception Caught' ELSE 'No Exception Raised' END, CASE WHEN v_error_caught THEN 'PASS' ELSE 'FAIL' END);

    -- TEST 5: Profile Role Trigger Attachment Check
    SELECT EXISTS (SELECT 1 FROM information_schema.triggers WHERE event_object_table = 'profiles' AND trigger_name = 'tr_protect_profile_immutable_fields') INTO v_res;
    INSERT INTO db_security_test_results VALUES (5, 'Profile Role Immutability Trigger Check', 'Privilege Escalation Protection', 'Trigger attached', CASE WHEN v_res THEN 'Trigger Attached' ELSE 'Trigger Missing' END, CASE WHEN v_res THEN 'PASS' ELSE 'FAIL' END);

    -- TEST 6: Artisan Verification Trigger Attachment Check
    SELECT EXISTS (SELECT 1 FROM information_schema.triggers WHERE event_object_table = 'artisans' AND trigger_name = 'tr_protect_artisan_immutable_fields') INTO v_res;
    INSERT INTO db_security_test_results VALUES (6, 'Artisan Verification Trigger Check', 'Privilege Escalation Protection', 'Trigger attached', CASE WHEN v_res THEN 'Trigger Attached' ELSE 'Trigger Missing' END, CASE WHEN v_res THEN 'PASS' ELSE 'FAIL' END);

    -- TEST 7: Task Ownership Trigger Attachment Check
    SELECT EXISTS (SELECT 1 FROM information_schema.triggers WHERE event_object_table = 'tasks' AND trigger_name = 'tr_protect_task_immutable_fields') INTO v_res;
    INSERT INTO db_security_test_results VALUES (7, 'Task Ownership Immutability Trigger Check', 'Data Integrity', 'Trigger attached', CASE WHEN v_res THEN 'Trigger Attached' ELSE 'Trigger Missing' END, CASE WHEN v_res THEN 'PASS' ELSE 'FAIL' END);

    -- TEST 8: Quote Immutability & Direct Status Tampering Trigger Check
    SELECT EXISTS (SELECT 1 FROM information_schema.triggers WHERE event_object_table = 'quotes' AND trigger_name = 'tr_protect_quote_immutable_fields') INTO v_res;
    INSERT INTO db_security_test_results VALUES (8, 'Quote Immutability Trigger Check', 'Quote Integrity', 'Trigger attached', CASE WHEN v_res THEN 'Trigger Attached' ELSE 'Trigger Missing' END, CASE WHEN v_res THEN 'PASS' ELSE 'FAIL' END);

    -- TEST 9: RLS Enablement Verification on Exposed Tables
    SELECT (COUNT(*) = 4) INTO v_res FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('profiles', 'artisans', 'tasks', 'quotes') AND rowsecurity = true;
    INSERT INTO db_security_test_results VALUES (9, 'Row Level Security Enablement Check', 'RLS Enforcement', 'RLS enabled on 4/4 tables', CASE WHEN v_res THEN 'RLS Enabled on 4/4 Tables' ELSE 'RLS Missing on Tables' END, CASE WHEN v_res THEN 'PASS' ELSE 'FAIL' END);

END $$;

SELECT test_id, test_name, category, expected_outcome, actual_outcome, status
FROM db_security_test_results ORDER BY test_id ASC;
