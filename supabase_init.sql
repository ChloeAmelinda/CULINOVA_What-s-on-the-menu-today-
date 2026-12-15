-- ============================================================================
-- CULINOVA — Smart Budget & Health-Aware Culinary Platform
-- Supabase PostgreSQL 16 Complete Initialization Script (Idempotent)
-- Chạy trực tiếp trong: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Bao gồm: 10 ENUMs, 13 Tables, Check Constraints (BR-07), 11 Indexes,
--          RLS/Permissions cho Spring Boot JDBC, Seed Data (BCrypt), Storage Bucket
-- ============================================================================

-- ============================================================================
-- 1. ENUMERATIONS (10 ENUMs — Idempotent)
-- ============================================================================
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'user_role' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.user_role AS ENUM ('USER', 'ADMIN');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'auth_provider' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.auth_provider AS ENUM ('LOCAL', 'GOOGLE', 'BOTH');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'cuisine_type' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.cuisine_type AS ENUM ('VIET', 'ASIA', 'EUROPE', 'OTHER');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'dish_mode' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.dish_mode AS ENUM ('COOK', 'EAT_OUT', 'BOTH');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'dish_status' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.dish_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'tag_type' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.tag_type AS ENUM ('ALLERGY', 'CONDITION');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'severity_level' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.severity_level AS ENUM ('FORBIDDEN', 'WARNING');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'report_reason' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.report_reason AS ENUM ('WRONG_PRICE', 'BAD_IMAGE', 'WRONG_ALLERGEN', 'SPAM');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'report_status' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.report_status AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'item_type' AND n.nspname = 'public'
    ) THEN
        CREATE TYPE public.item_type AS ENUM ('FOOD', 'DRINK');
    END IF;
END $$;

-- ============================================================================
-- 2. TABLES (13 Tables — Schema public, khớp 100% Hibernate ddl-auto: validate)
-- ============================================================================

-- 2.1. exchange_rates (tạo trước users vì có FK preferred_currency)
CREATE TABLE IF NOT EXISTS public.exchange_rates (
    currency_code VARCHAR(10)    PRIMARY KEY,
    rate_to_vnd   DECIMAL(15, 4) NOT NULL CHECK (rate_to_vnd > 0),
    updated_at    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2.2. users (tách biệt hoàn toàn với auth.users của Supabase)
CREATE TABLE IF NOT EXISTS public.users (
    id                 BIGSERIAL             PRIMARY KEY,
    email              VARCHAR(255)          UNIQUE NOT NULL,
    password_hash      VARCHAR(255),
    full_name          VARCHAR(100),
    avatar_url         TEXT,
    role               public.user_role      NOT NULL DEFAULT 'USER',
    auth_provider      public.auth_provider  NOT NULL DEFAULT 'LOCAL',
    google_id          VARCHAR(255),
    preferred_currency VARCHAR(10)           NOT NULL DEFAULT 'VND' REFERENCES public.exchange_rates(currency_code),
    is_verified        BOOLEAN               NOT NULL DEFAULT FALSE,
    is_active          BOOLEAN               NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMP             NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2.3. email_otps
CREATE TABLE IF NOT EXISTS public.email_otps (
    id           BIGSERIAL    PRIMARY KEY,
    email        VARCHAR(255) NOT NULL,
    otp_code     VARCHAR(6)   NOT NULL,
    expires_at   TIMESTAMP    NOT NULL,
    resend_count INT          NOT NULL DEFAULT 0,
    is_used      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2.4. health_tags
CREATE TABLE IF NOT EXISTS public.health_tags (
    id              BIGSERIAL       PRIMARY KEY,
    name            VARCHAR(100)    UNIQUE NOT NULL,
    type            public.tag_type NOT NULL,
    warning_message TEXT
);

-- 2.5. user_health_profiles (N:N users <-> health_tags)
CREATE TABLE IF NOT EXISTS public.user_health_profiles (
    user_id       BIGINT NOT NULL REFERENCES public.users(id)       ON DELETE CASCADE,
    health_tag_id BIGINT NOT NULL REFERENCES public.health_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, health_tag_id)
);

-- 2.6. ingredients
CREATE TABLE IF NOT EXISTS public.ingredients (
    id                  BIGSERIAL      PRIMARY KEY,
    name                VARCHAR(150)   UNIQUE NOT NULL,
    category            VARCHAR(100),
    default_unit        VARCHAR(30),
    reference_price_vnd DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (reference_price_vnd >= 0)
);

-- 2.7. ingredient_health_tags (N:N ingredients <-> health_tags)
CREATE TABLE IF NOT EXISTS public.ingredient_health_tags (
    ingredient_id BIGINT                NOT NULL REFERENCES public.ingredients(id) ON DELETE CASCADE,
    health_tag_id BIGINT                NOT NULL REFERENCES public.health_tags(id) ON DELETE CASCADE,
    severity      public.severity_level NOT NULL,
    PRIMARY KEY (ingredient_id, health_tag_id)
);

-- 2.8. dishes (FOOD & DRINK)
-- Lưu ý: item_type dùng VARCHAR(10) + CHECK ('FOOD', 'DRINK') để khớp 100% với
-- @Enumerated(EnumType.STRING) trong Dish.java (tránh lỗi ddl-auto: validate).
CREATE TABLE IF NOT EXISTS public.dishes (
    id                       BIGSERIAL           PRIMARY KEY,
    author_id                BIGINT              NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    item_type                VARCHAR(10)         NOT NULL DEFAULT 'FOOD' CHECK (item_type IN ('FOOD', 'DRINK')),
    name                     VARCHAR(200)        NOT NULL,
    image_url                TEXT,
    cuisine_type             public.cuisine_type NOT NULL DEFAULT 'VIET',
    mode                     public.dish_mode    NOT NULL,
    estimated_cook_price_vnd DECIMAL(12, 2)      CHECK (estimated_cook_price_vnd >= 0),
    eat_out_min_price_vnd    DECIMAL(12, 2)      CHECK (eat_out_min_price_vnd >= 0),
    eat_out_max_price_vnd    DECIMAL(12, 2)      CHECK (eat_out_max_price_vnd >= 0),
    prep_time_mins           INT                 CHECK (prep_time_mins >= 0),
    instructions             JSONB,
    is_representative        BOOLEAN             NOT NULL DEFAULT FALSE,
    status                   public.dish_status  NOT NULL DEFAULT 'PENDING',
    reject_reason            TEXT,
    avg_rating               DECIMAL(3, 2)       NOT NULL DEFAULT 0.00,
    review_count             INT                 NOT NULL DEFAULT 0,
    created_at               TIMESTAMP           NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- BR-07: Từ chối món UGC bắt buộc có reject_reason >= 10 ký tự
    CONSTRAINT chk_dishes_reject_reason CHECK (
        status <> 'REJECTED'
        OR (reject_reason IS NOT NULL AND LENGTH(TRIM(reject_reason)) >= 10)
    )
);

-- Đảm bảo tương thích nếu bảng dishes đã tồn tại từ bản cũ chưa có cột đánh giá
ALTER TABLE public.dishes
    ADD COLUMN IF NOT EXISTS avg_rating   DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS review_count INT           NOT NULL DEFAULT 0;

-- 2.9. dish_ingredients
CREATE TABLE IF NOT EXISTS public.dish_ingredients (
    id                  BIGSERIAL      PRIMARY KEY,
    dish_id             BIGINT         NOT NULL REFERENCES public.dishes(id)      ON DELETE CASCADE,
    ingredient_id       BIGINT         NOT NULL REFERENCES public.ingredients(id) ON DELETE RESTRICT,
    quantity            DECIMAL(10, 2) NOT NULL CHECK (quantity > 0),
    unit                VARCHAR(30)    NOT NULL,
    estimated_price_vnd DECIMAL(12, 2) NOT NULL CHECK (estimated_price_vnd >= 0)
);

-- 2.10. reports
CREATE TABLE IF NOT EXISTS public.reports (
    id          BIGSERIAL            PRIMARY KEY,
    reporter_id BIGINT               NOT NULL REFERENCES public.users(id)  ON DELETE CASCADE,
    dish_id     BIGINT               NOT NULL REFERENCES public.dishes(id) ON DELETE CASCADE,
    reason      public.report_reason NOT NULL,
    description TEXT,
    status      public.report_status NOT NULL DEFAULT 'OPEN',
    handled_by  BIGINT               REFERENCES public.users(id) ON DELETE SET NULL,
    created_at  TIMESTAMP            NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2.11. daily_visits (Analytics lượt truy cập theo ngày)
CREATE TABLE IF NOT EXISTS public.daily_visits (
    visit_date      DATE PRIMARY KEY,
    total_views     INT  NOT NULL DEFAULT 0,
    unique_visitors INT  NOT NULL DEFAULT 0
);

-- 2.12. dish_reviews (Đánh giá gốc + Bình luận trả lời Reply 1 cấp)
CREATE TABLE IF NOT EXISTS public.dish_reviews (
    id         BIGSERIAL PRIMARY KEY,
    dish_id    BIGINT    NOT NULL REFERENCES public.dishes(id)       ON DELETE CASCADE,
    user_id    BIGINT    NOT NULL REFERENCES public.users(id)        ON DELETE CASCADE,
    parent_id  BIGINT    NULL     REFERENCES public.dish_reviews(id) ON DELETE CASCADE,
    rating     SMALLINT  NULL     CHECK (rating BETWEEN 1 AND 5),
    comment    TEXT      NOT NULL CHECK (CHAR_LENGTH(TRIM(comment)) BETWEEN 5 AND 500),
    is_hidden  BOOLEAN   NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_dish_reviews_root_or_reply CHECK (
        (parent_id IS NULL AND rating IS NOT NULL)
        OR (parent_id IS NOT NULL AND rating IS NULL)
    )
);

-- 2.13. site_reviews (Đánh giá trải nghiệm trang web)
CREATE TABLE IF NOT EXISTS public.site_reviews (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT    NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    rating      SMALLINT  NOT NULL CHECK (rating BETWEEN 1 AND 5),
    tags        JSONB     NOT NULL DEFAULT '[]'::jsonb,
    comment     TEXT,
    is_featured BOOLEAN   NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 3. INDEXES (11 Indexes tối ưu truy vấn — Idempotent)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_dishes_status_type_rep
    ON public.dishes (status, item_type, is_representative);

CREATE INDEX IF NOT EXISTS idx_dishes_mode
    ON public.dishes (mode);

CREATE INDEX IF NOT EXISTS idx_dishes_author
    ON public.dishes (author_id);

CREATE INDEX IF NOT EXISTS idx_dish_ingredients_dish
    ON public.dish_ingredients (dish_id);

CREATE INDEX IF NOT EXISTS idx_dish_ingredients_ing
    ON public.dish_ingredients (ingredient_id);

CREATE INDEX IF NOT EXISTS idx_user_health_profiles_tag
    ON public.user_health_profiles (health_tag_id);

CREATE INDEX IF NOT EXISTS idx_email_otps_email_exp
    ON public.email_otps (email, expires_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_dish_reviews_user_root
    ON public.dish_reviews (dish_id, user_id)
    WHERE parent_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_dish_reviews_dish_visible_created
    ON public.dish_reviews (dish_id, is_hidden, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_reviews_featured
    ON public.site_reviews (is_featured, created_at DESC)
    WHERE is_featured = TRUE;

CREATE INDEX IF NOT EXISTS idx_reports_status_created
    ON public.reports (status, created_at DESC);

-- ============================================================================
-- 4. BẢO MẬT & QUYỀN TRUY CẬP CHO BACKEND SPRING BOOT (JDBC)
-- ============================================================================
-- Tắt RLS trên toàn bộ bảng ứng dụng để Hibernate/JPA kết nối trực tiếp qua JDBC
-- (user postgres / service_role) không bị chặn truy vấn.
ALTER TABLE public.exchange_rates         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.users                  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_otps             DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_tags            DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_health_profiles   DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients            DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredient_health_tags DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.dishes                 DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.dish_ingredients       DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports                DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_visits           DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.dish_reviews           DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_reviews           DISABLE ROW LEVEL SECURITY;

-- Cấp toàn quyền cho postgres & service_role (Backend Spring Boot)
GRANT USAGE ON SCHEMA public TO postgres, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES    IN SCHEMA public TO postgres, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;

-- Bảo vệ lớp PostgREST công khai: vì Frontend chỉ gọi Spring Boot REST API
-- (không gọi trực tiếp Supabase Data API), thu hồi quyền truy cập trực tiếp từ anon/authenticated
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

-- ============================================================================
-- 5. SEED DATA (Tỷ giá, Health Tags, 1 ADMIN & 1 USER mẫu đã mã hóa BCrypt)
-- ============================================================================

-- 5.1. Tỷ giá tiền tệ
INSERT INTO public.exchange_rates (currency_code, rate_to_vnd) VALUES
    ('VND', 1.0000),
    ('USD', 25400.0000),
    ('JPY', 165.0000),
    ('KRW', 18.5000)
ON CONFLICT (currency_code) DO NOTHING;

-- 5.2. Danh mục Health Tags (8 ALLERGY + 4 CONDITION)
INSERT INTO public.health_tags (name, type, warning_message) VALUES
    -- ALLERGY (Hard Filter - Món ăn & Đồ uống)
    ('Hải sản',              'ALLERGY',   'Chứa thành phần hải sản (tôm, cua, mực, nước mắm...) có nguy cơ gây dị ứng.'),
    ('Đậu phộng',            'ALLERGY',   'Chứa đậu phộng (lạc) có nguy cơ gây sốc phản vệ.'),
    ('Trứng',                'ALLERGY',   'Chứa trứng hoặc chế phẩm từ trứng.'),
    ('Sữa / Lactose',        'ALLERGY',   'Chứa sữa tươi, sữa đặc, kem béo hoặc lactose.'),
    ('Các loại hạt',         'ALLERGY',   'Chứa các loại hạt (hạnh nhân, óc chó, hạt điều...).'),
    ('Đậu nành',             'ALLERGY',   'Chứa đậu nành hoặc chế phẩm từ đậu nành.'),
    ('Trái cây họ cam quýt', 'ALLERGY',   'Chứa thành phần họ cam quýt (cam, chanh, bưởi, tắc...).'),
    ('Caffeine',             'ALLERGY',   'Chứa caffeine (cà phê, trà đậm, matcha, nước tăng lực...).'),
    -- CONDITION (Soft Warning - Món ăn & Đồ uống)
    ('Gout',                 'CONDITION', 'Chứa thịt đỏ, hải sản, bia hoặc đồ uống giàu fructose — cần hạn chế cho người bệnh Gout.'),
    ('Tiểu đường',           'CONDITION', 'Nhiều tinh bột hoặc đường (trà sữa, nước ngọt) — cần lưu ý đường huyết.'),
    ('Dạ dày',               'CONDITION', 'Món cay chua, cà phê đậm hoặc đồ uống có gas — có thể kích ứng dạ dày.'),
    ('Cao huyết áp',         'CONDITION', 'Chứa nhiều muối hoặc giàu caffeine/nước tăng lực — cần theo dõi huyết áp.')
ON CONFLICT (name) DO NOTHING;

-- 5.3. Tài khoản mẫu đã mã hóa BCrypt (strength 10, tương thích Spring Security BCryptPasswordEncoder)
--   - ADMIN: admin@culinova.vn / Admin@123456
--   - USER:  user@culinova.vn  / User@123456
--   (Hãy đổi mật khẩu ngay sau khi đưa lên Production!)
INSERT INTO public.users (
    email, password_hash, full_name, role, auth_provider, preferred_currency, is_verified, is_active
) VALUES
    (
        'admin@culinova.vn',
        '$2a$10$.9ujeih4GznKd8Q2DfeFyuc2yMVFVUPfxqDEibeRuT5vlfc/MaOTu',
        'Culinova Admin',
        'ADMIN',
        'LOCAL',
        'VND',
        TRUE,
        TRUE
    ),
    (
        'user@culinova.vn',
        '$2a$10$wEVonfQ1mXHLRVqfsOLog.JKLfBv88vUP/7fwzGXmt7AnqvG51Oki',
        'Người dùng Culinova',
        'USER',
        'LOCAL',
        'VND',
        TRUE,
        TRUE
    )
ON CONFLICT (email) DO NOTHING;

-- ============================================================================
-- 6. SUPABASE STORAGE BUCKET (culinova-media — Public Read cho ảnh món & avatar)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'culinova-media',
    'culinova-media',
    TRUE,
    5242880, -- 5 MB (khớp spring.servlet.multipart.max-file-size)
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public             = EXCLUDED.public,
    file_size_limit    = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Policy cho phép đọc công khai (SELECT) để Frontend hiển thị dishes.image_url & users.avatar_url
DROP POLICY IF EXISTS "Public read culinova-media" ON storage.objects;
CREATE POLICY "Public read culinova-media"
    ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'culinova-media');

-- Policy cho phép Backend (service_role) toàn quyền upload/cập nhật/xóa ảnh trong bucket
DROP POLICY IF EXISTS "Service role full access culinova-media" ON storage.objects;
CREATE POLICY "Service role full access culinova-media"
    ON storage.objects
    FOR ALL
    TO service_role
    USING (bucket_id = 'culinova-media')
    WITH CHECK (bucket_id = 'culinova-media');

