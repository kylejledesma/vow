-- Supabase Realtime only streams tables added to this publication.
-- Chat needs it; nothing else does yet (Phase 2+ can add more as needed).
alter publication supabase_realtime add table messages;
