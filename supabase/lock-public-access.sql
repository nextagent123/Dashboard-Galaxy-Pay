-- Khóa truy cập trực tiếp bằng khóa công khai: chỉ máy chủ (service role) đọc và ghi.
-- RLS vẫn bật và không còn policy nào, nên khóa công khai không thấy dòng nào.
DROP POLICY IF EXISTS "Allow public read" ON dashboard_data;
DROP POLICY IF EXISTS "Allow authenticated update" ON dashboard_data;
DROP POLICY IF EXISTS "Allow all for anon" ON merchant_onboarding;
DROP POLICY IF EXISTS "Allow all for anon" ON merchant_status_history;
