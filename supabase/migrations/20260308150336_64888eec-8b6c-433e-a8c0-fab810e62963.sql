SELECT cron.schedule(
  'cleanup-old-community-posts',
  '0 3 * * *',
  $$
  SELECT net.http_post(
    url := 'https://nngqerdtzkzqmqsvrntt.supabase.co/functions/v1/cleanup-old-posts',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5uZ3FlcmR0emt6cW1xc3ZybnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI2NTAyMTMsImV4cCI6MjA4ODIyNjIxM30.7DVCzv0i2uy2mDMILqdyvCRpxgz6t8SR8P0-YaIwDvE"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);