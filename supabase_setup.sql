-- ==========================================
-- 1. Create Tables
-- ==========================================

-- A. Collections Table
CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- B. Products Table
CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC NOT NULL DEFAULT 0,
    collection_id TEXT REFERENCES collections(id) ON DELETE SET NULL,
    images JSONB NOT NULL DEFAULT '[]'::jsonb,
    sizes JSONB NOT NULL DEFAULT '[]'::jsonb,
    colors JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- C. Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    product_id TEXT,
    product_name TEXT,
    selected_size TEXT,
    selected_color_name TEXT,
    selected_color_image TEXT,
    cut_text TEXT,
    with_diacritics BOOLEAN DEFAULT false NOT NULL,
    base_price NUMERIC NOT NULL DEFAULT 0,
    additional_price NUMERIC NOT NULL DEFAULT 0,
    total_price NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'قيد الانتظار',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- D. Settings Table
CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY DEFAULT 'main_settings',
    banner_title TEXT NOT NULL,
    banner_description TEXT NOT NULL,
    slider_images JSONB NOT NULL DEFAULT '[]'::jsonb,
    footer_text TEXT NOT NULL,
    footer_links JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);


-- ==========================================
-- 2. Populate Seed Initial Data
-- ==========================================

-- Populate Settings
INSERT INTO settings (id, banner_title, banner_description, slider_images, footer_text, footer_links, updated_at)
VALUES (
    'main_settings',
    'تصاميم وقصّ الفينيل بدقة كتر لجميع مناسباتكم',
    'في ذكريات عروس، نصنع الفن يدوياً بالطلب! اختر صندوقك، درع الأكريليك، أو إكسسوارات حفل زفافك وسنقوم بقص وتثبيت الفينيل بالأسماء والتصاميم التي تعشقها.',
    '["https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80"]'::jsonb,
    '© 2026 ذكريات عروس. جميع الحقوق محفوظة. صُنع بكل حب.',
    '[{"name": "الرئيسية", "url": "/"}, {"name": "تتبع طلبك", "url": "/#track"}, {"name": "تواصل معنا", "url": "https://wa.me/963900000000"}]'::jsonb,
    timezone('utc'::text, now())
) ON CONFLICT (id) DO UPDATE SET
    banner_title = EXCLUDED.banner_title,
    banner_description = EXCLUDED.banner_description,
    slider_images = EXCLUDED.slider_images,
    footer_text = EXCLUDED.footer_text,
    footer_links = EXCLUDED.footer_links,
    updated_at = timezone('utc'::text, now());

-- Populate Collections
INSERT INTO collections (id, name, image_url, created_at)
VALUES 
('coll-1', 'مجموعات زفاف كلاسيكية', 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80', timezone('utc'::text, now())),
('coll-2', 'علب وصناديق المهر', 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=600&q=80', timezone('utc'::text, now()))
ON CONFLICT (id) DO NOTHING;

-- Populate Products
INSERT INTO products (id, name, description, price, collection_id, images, sizes, colors, created_at)
VALUES 
(
    'prod-1', 
    'درع أكريليك زفاف فاخر', 
    'درع من الأكريليك الفاخر المقاوم للكسر، يتم قصه بدقة عالية بالاسم والتاريخ حسب رغبتكم. مناسب للتقديم أو التزيين.',
    150000,
    'coll-1',
    '["https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=800&q=80"]'::jsonb,
    '[{"name": "صغير (20x15 سم)", "additional_price": 0}, {"name": "وسط (30x20 سم)", "additional_price": 25000}, {"name": "كبير (40x30 سم)", "additional_price": 60000}]'::jsonb,
    '[{"name": "ذهبي ميرور", "image_url": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=100&q=80", "additional_price": 10000}, {"name": "فضي براق", "image_url": "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=100&q=80", "additional_price": 5000}, {"name": "أبيض ناصع", "image_url": "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=100&q=80", "additional_price": 0}]'::jsonb,
    timezone('utc'::text, now())
),
(
    'prod-2',
    'صندوق المهر والشبكة الخشبي',
    'صندوق خشبي مخصص لحفظ شبكة العروس والمهر، مغطى بالجلد المخملي ومزين باسم العروسين من الفينيل الذهبي اللامع.',
    280000,
    'coll-2',
    '["https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80"]'::jsonb,
    '[{"name": "قياس موحد", "additional_price": 0}]'::jsonb,
    '[{"name": "ذهبي ملكي", "image_url": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=100&q=80", "additional_price": 0}, {"name": "خمري مخملي", "image_url": "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=100&q=80", "additional_price": 15000}]'::jsonb,
    timezone('utc'::text, now())
)
ON CONFLICT (id) DO NOTHING;


-- ==========================================
-- 3. Row Level Security (RLS) Configuration
-- ==========================================

-- For simplicity in public workflows, you can disable RLS. This is the fastest way:
ALTER TABLE collections DISABLE ROW LEVEL SECURITY;
ALTER TABLE products DISABLE ROW LEVEL SECURITY;
ALTER TABLE orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE settings DISABLE ROW LEVEL SECURITY;

-- Backup permissive policies if RLS is enabled or forced in Supabase:
DROP POLICY IF EXISTS "Public Full Access on Collections" ON collections;
CREATE POLICY "Public Full Access on Collections" ON collections FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Full Access on Products" ON products;
CREATE POLICY "Public Full Access on Products" ON products FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Full Access on Orders" ON orders;
CREATE POLICY "Public Full Access on Orders" ON orders FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Full Access on Settings" ON settings;
CREATE POLICY "Public Full Access on Settings" ON settings FOR ALL USING (true) WITH CHECK (true);


-- ==========================================
-- 4. Supabase Storage Bucket Setup
-- ==========================================

-- Create the public bucket named "uploads" for images
INSERT INTO storage.buckets (id, name, public)
VALUES ('uploads', 'uploads', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for Uploads
-- A. Allow anyone to retrieve/view files
DROP POLICY IF EXISTS "Bride Memories Public Read Access" ON storage.objects;
CREATE POLICY "Bride Memories Public Read Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'uploads');

-- B. Allow anyone to upload/insert files
DROP POLICY IF EXISTS "Bride Memories Public Insert Access" ON storage.objects;
CREATE POLICY "Bride Memories Public Insert Access"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'uploads');

-- C. Allow anyone to update files
DROP POLICY IF EXISTS "Bride Memories Public Update Access" ON storage.objects;
CREATE POLICY "Bride Memories Public Update Access"
ON storage.objects FOR UPDATE
USING (bucket_id = 'uploads');

-- D. Allow anyone to delete files
DROP POLICY IF EXISTS "Bride Memories Public Delete Access" ON storage.objects;
CREATE POLICY "Bride Memories Public Delete Access"
ON storage.objects FOR DELETE
USING (bucket_id = 'uploads');
