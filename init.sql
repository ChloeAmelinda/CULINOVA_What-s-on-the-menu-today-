-- ============================================================================
-- CULINOVA - Smart Budget & Health-Aware Culinary Platform
-- PostgreSQL 16 Initialization Script (9 ENUMs, 10 Tables, BR-07, 7 Indexes, Seed)
-- ============================================================================

-- 1. ENUMERATIONS (9 ENUMs)
CREATE TYPE user_role AS ENUM ('USER', 'ADMIN');
CREATE TYPE auth_provider AS ENUM ('LOCAL', 'GOOGLE', 'BOTH');
CREATE TYPE cuisine_type AS ENUM ('VIET', 'ASIA', 'EUROPE', 'OTHER');
CREATE TYPE dish_mode AS ENUM ('COOK', 'EAT_OUT', 'BOTH');
CREATE TYPE dish_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE tag_type AS ENUM ('ALLERGY', 'CONDITION');
CREATE TYPE severity_level AS ENUM ('FORBIDDEN', 'WARNING');
CREATE TYPE report_reason AS ENUM ('WRONG_PRICE', 'BAD_IMAGE', 'WRONG_ALLERGEN', 'SPAM');
CREATE TYPE report_status AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');

-- 2. TABLES (10 Tables)

-- 3. exchange_rates (created before users for preferred_currency FK)
CREATE TABLE exchange_rates (
    currency_code VARCHAR(10) PRIMARY KEY,
    rate_to_vnd   DECIMAL(15, 4) NOT NULL CHECK (rate_to_vnd > 0),
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 1. users
CREATE TABLE users (
    id                 BIGSERIAL PRIMARY KEY,
    email              VARCHAR(255) UNIQUE NOT NULL,
    password_hash      VARCHAR(255),
    full_name          VARCHAR(100),
    avatar_url         TEXT,
    role               user_role NOT NULL DEFAULT 'USER',
    auth_provider      auth_provider NOT NULL DEFAULT 'LOCAL',
    google_id          VARCHAR(255),
    preferred_currency VARCHAR(10) NOT NULL DEFAULT 'VND' REFERENCES exchange_rates(currency_code),
    is_verified        BOOLEAN NOT NULL DEFAULT FALSE,
    is_active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. email_otps
CREATE TABLE email_otps (
    id           BIGSERIAL PRIMARY KEY,
    email        VARCHAR(255) NOT NULL,
    otp_code     VARCHAR(6) NOT NULL,
    expires_at   TIMESTAMP NOT NULL,
    resend_count INT NOT NULL DEFAULT 0,
    is_used      BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. health_tags
CREATE TABLE health_tags (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100) UNIQUE NOT NULL,
    type            tag_type NOT NULL,
    warning_message TEXT
);

-- 5. user_health_profiles (N:N users <-> health_tags)
CREATE TABLE user_health_profiles (
    user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    health_tag_id BIGINT NOT NULL REFERENCES health_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, health_tag_id)
);

-- 6. ingredients
CREATE TABLE ingredients (
    id                  BIGSERIAL PRIMARY KEY,
    name                VARCHAR(150) UNIQUE NOT NULL,
    category            VARCHAR(100),
    default_unit        VARCHAR(30),
    reference_price_vnd DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (reference_price_vnd >= 0)
);

-- 7. ingredient_health_tags (N:N ingredients <-> health_tags)
CREATE TABLE ingredient_health_tags (
    ingredient_id BIGINT NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    health_tag_id BIGINT NOT NULL REFERENCES health_tags(id) ON DELETE CASCADE,
    severity      severity_level NOT NULL,
    PRIMARY KEY (ingredient_id, health_tag_id)
);

-- 8. dishes (FOOD & DRINK)
CREATE TABLE dishes (
    id                       BIGSERIAL PRIMARY KEY,
    author_id                BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type                VARCHAR(10) NOT NULL DEFAULT 'FOOD' CHECK (item_type IN ('FOOD', 'DRINK')),
    name                     VARCHAR(200) NOT NULL,
    image_url                TEXT,
    cuisine_type             cuisine_type NOT NULL DEFAULT 'VIET',
    mode                     dish_mode NOT NULL,
    estimated_cook_price_vnd DECIMAL(12, 2) CHECK (estimated_cook_price_vnd >= 0),
    eat_out_min_price_vnd    DECIMAL(12, 2) CHECK (eat_out_min_price_vnd >= 0),
    eat_out_max_price_vnd    DECIMAL(12, 2) CHECK (eat_out_max_price_vnd >= 0),
    prep_time_mins           INT CHECK (prep_time_mins >= 0),
    instructions             JSONB,
    is_representative        BOOLEAN NOT NULL DEFAULT FALSE,
    status                   dish_status NOT NULL DEFAULT 'PENDING',
    reject_reason            TEXT,
    created_at               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- BR-07: Rejecting UGC requires reject_reason >= 10 characters
    CONSTRAINT chk_dishes_reject_reason CHECK (
        status <> 'REJECTED'
        OR (reject_reason IS NOT NULL AND LENGTH(TRIM(reject_reason)) >= 10)
    )
);

-- 9. dish_ingredients (Composition with dishes)
CREATE TABLE dish_ingredients (
    id                  BIGSERIAL PRIMARY KEY,
    dish_id             BIGINT NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
    ingredient_id       BIGINT NOT NULL REFERENCES ingredients(id) ON DELETE RESTRICT,
    quantity            DECIMAL(10, 2) NOT NULL CHECK (quantity > 0),
    unit                VARCHAR(30) NOT NULL,
    estimated_price_vnd DECIMAL(12, 2) NOT NULL CHECK (estimated_price_vnd >= 0)
);

-- 10. reports
CREATE TABLE reports (
    id          BIGSERIAL PRIMARY KEY,
    reporter_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    dish_id     BIGINT NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
    reason      report_reason NOT NULL,
    description TEXT,
    status      report_status NOT NULL DEFAULT 'OPEN',
    handled_by  BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. INDEXES (7 Indexes for query optimization)
CREATE INDEX idx_dishes_status_type_rep ON dishes (status, item_type, is_representative);
CREATE INDEX idx_dishes_mode ON dishes (mode);
CREATE INDEX idx_dishes_author ON dishes (author_id);
CREATE INDEX idx_dish_ingredients_dish ON dish_ingredients (dish_id);
CREATE INDEX idx_dish_ingredients_ing ON dish_ingredients (ingredient_id);
CREATE INDEX idx_user_health_profiles_tag ON user_health_profiles (health_tag_id);
CREATE INDEX idx_email_otps_email_exp ON email_otps (email, expires_at DESC);

-- 4. SEED DATA (exchange_rates & health_tags)
INSERT INTO exchange_rates (currency_code, rate_to_vnd) VALUES
    ('VND', 1.0000),
    ('USD', 25400.0000),
    ('JPY', 165.0000),
    ('KRW', 18.5000)
ON CONFLICT (currency_code) DO NOTHING;

INSERT INTO health_tags (name, type, warning_message) VALUES
    -- ALLERGY (Hard Filter - Món ăn & Đồ uống)
    ('Hải sản', 'ALLERGY', 'Chứa thành phần hải sản (tôm, cua, mực, nước mắm...) có nguy cơ gây dị ứng.'),
    ('Đậu phộng', 'ALLERGY', 'Chứa đậu phộng (lạc) có nguy cơ gây sốc phản vệ.'),
    ('Trứng', 'ALLERGY', 'Chứa trứng hoặc chế phẩm từ trứng.'),
    ('Sữa / Lactose', 'ALLERGY', 'Chứa sữa tươi, sữa đặc, kem béo hoặc lactose.'),
    ('Các loại hạt', 'ALLERGY', 'Chứa các loại hạt (hạnh nhân, óc chó, hạt điều...).'),
    ('Đậu nành', 'ALLERGY', 'Chứa đậu nành hoặc chế phẩm từ đậu nành.'),
    ('Trái cây họ cam quýt', 'ALLERGY', 'Chứa thành phần họ cam quýt (cam, chanh, bưởi, tắc...).'),
    ('Caffeine', 'ALLERGY', 'Chứa caffeine (cà phê, trà đậm, matcha, nước tăng lực...).'),
    -- CONDITION (Soft Warning - Món ăn & Đồ uống)
    ('Gout', 'CONDITION', 'Chứa thịt đỏ, hải sản, bia hoặc đồ uống giàu fructose — cần hạn chế cho người bệnh Gout.'),
    ('Tiểu đường', 'CONDITION', 'Nhiều tinh bột hoặc đường (trà sữa, nước ngọt) — cần lưu ý đường huyết.'),
    ('Dạ dày', 'CONDITION', 'Món cay chua, cà phê đậm hoặc đồ uống có gas — có thể kích ứng dạ dày.'),
    ('Cao huyết áp', 'CONDITION', 'Chứa nhiều muối hoặc giàu caffeine/nước tăng lực — cần theo dõi huyết áp.')
ON CONFLICT (name) DO NOTHING;

