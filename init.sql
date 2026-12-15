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

-- 5. ANALYTICS (Thống kê lượt truy cập theo ngày)
CREATE TABLE IF NOT EXISTS daily_visits (
    visit_date DATE PRIMARY KEY,
    total_views INT NOT NULL DEFAULT 0,
    unique_visitors INT NOT NULL DEFAULT 0
);

-- ============================================================================
-- 6. REVIEWS & RATINGS (Đánh giá & Bình luận Món ăn/Đồ uống + Trang web)
-- ============================================================================

-- 6.1. Cập nhật bảng dishes
ALTER TABLE dishes
    ADD COLUMN IF NOT EXISTS avg_rating   DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS review_count INT           NOT NULL DEFAULT 0;

-- 6.2. Bảng dish_reviews (Đánh giá gốc + Bình luận trả lời Reply 1 cấp)
CREATE TABLE IF NOT EXISTS dish_reviews (
    id         BIGSERIAL PRIMARY KEY,
    dish_id    BIGINT    NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
    user_id    BIGINT    NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
    parent_id  BIGINT    NULL     REFERENCES dish_reviews(id) ON DELETE CASCADE,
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

-- Mỗi User chỉ được chấm sao (đánh giá gốc) 1 lần trên mỗi món
CREATE UNIQUE INDEX IF NOT EXISTS uq_dish_reviews_user_root
    ON dish_reviews (dish_id, user_id)
    WHERE parent_id IS NULL;

-- Tối ưu truy vấn đánh giá hiển thị theo món (mới nhất trước)
CREATE INDEX IF NOT EXISTS idx_dish_reviews_dish_visible_created
    ON dish_reviews (dish_id, is_hidden, created_at DESC);

-- 6.3. Bảng site_reviews (Đánh giá trải nghiệm trang web)
CREATE TABLE IF NOT EXISTS site_reviews (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT    NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    rating      SMALLINT  NOT NULL CHECK (rating BETWEEN 1 AND 5),
    tags        JSONB     NOT NULL DEFAULT '[]'::jsonb,
    comment     TEXT,
    is_featured BOOLEAN   NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6.4. Dữ liệu mẫu (Idempotent)
-- Tài khoản tác giả & 6 người dùng mẫu phục vụ dữ liệu đánh giá
INSERT INTO users (email, password_hash, full_name, role, auth_provider, preferred_currency, is_verified, is_active) VALUES
    ('culinova@culinova.vn',    NULL, 'Culinova Kitchen',  'ADMIN', 'LOCAL',  'VND', TRUE, TRUE),
    ('minh.nguyen@culinova.vn', NULL, 'Nguyễn Hoàng Minh', 'USER',  'LOCAL',  'VND', TRUE, TRUE),
    ('lan.tran@culinova.vn',    NULL, 'Trần Ngọc Lan',     'USER',  'GOOGLE', 'VND', TRUE, TRUE),
    ('huy.pham@culinova.vn',    NULL, 'Phạm Gia Huy',      'USER',  'LOCAL',  'VND', TRUE, TRUE),
    ('thao.le@culinova.vn',     NULL, 'Lê Phương Thảo',    'USER',  'GOOGLE', 'VND', TRUE, TRUE),
    ('duc.vo@culinova.vn',      NULL, 'Võ Minh Đức',       'USER',  'LOCAL',  'VND', TRUE, TRUE),
    ('anh.pham@culinova.vn',    NULL, 'Phạm Quỳnh Anh',    'USER',  'GOOGLE', 'VND', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

-- Đánh giá gốc (1–5 sao) cho 13 món ăn & đồ uống phổ biến (26 đánh giá gốc)
INSERT INTO dish_reviews (dish_id, user_id, parent_id, rating, comment)
SELECT d.id, u.id, NULL, v.rating, v.comment
FROM (VALUES
    ('Phở bò tái',                     'minh.nguyen@culinova.vn', 5, 'Nước dùng ngọt thanh tự nhiên, chi phí tự nấu chuẩn sát với giá chợ hiện tại.'),
    ('Phở bò tái',                     'lan.tran@culinova.vn',    4, 'Công thức dễ làm theo, mình giảm muối một chút cho hợp khẩu vị gia đình.'),
    ('Phở bò tái',                     'huy.pham@culinova.vn',    2, 'Thời gian ninh nước dùng thực tế hơi lâu hơn 35 phút nếu muốn xương thật ngọt.'),
    ('Bún chả Hà Nội',                 'thao.le@culinova.vn',     3, 'Nước chấm pha ổn nhưng khẩu phần thịt gợi ý hơi ít cho hai người ăn.'),
    ('Bún chả Hà Nội',                 'duc.vo@culinova.vn',      5, 'Ướp thịt ba chỉ theo hướng dẫn nướng lên thơm nức, nước chấm chua ngọt vừa miệng lắm.'),
    ('Bún chả Hà Nội',                 'anh.pham@culinova.vn',    4, 'Món ngon, hệ thống tự động cảnh báo nước mắm cho người dị ứng hải sản rất tinh tế.'),
    ('Cơm tấm sườn trứng',             'minh.nguyen@culinova.vn', 1, 'Phần ướp sườn hơi ngọt so với khẩu vị miền Bắc, cần giảm bớt đường.'),
    ('Cơm tấm sườn trứng',             'duc.vo@culinova.vn',      5, 'Sườn nướng mật ong mềm thấm, trứng ốp la lòng đào béo ngậy, nấu tại nhà rẻ hơn ăn ngoài nhiều.'),
    ('Bánh mì ốp la pate',             'huy.pham@culinova.vn',    5, 'Bữa sáng siêu nhanh chỉ 10 phút mà chưa tới 20 nghìn, quá hợp túi tiền sinh viên.'),
    ('Bánh mì ốp la pate',             'anh.pham@culinova.vn',    4, 'Đơn giản dễ làm, mình thêm chút dưa leo ngò rí và tương ớt ăn rất cuốn.'),
    ('Bún bò Huế cay nồng',            'duc.vo@culinova.vn',      5, 'Nước dùng thơm mùi sả và sa tế đậm đà, tự nấu cuối tuần cho cả nhà ăn rất đã.'),
    ('Bún bò Huế cay nồng',            'lan.tran@culinova.vn',    3, 'Hương vị chuẩn nhưng hơi cay với người bị đau dạ dày, may là web có cảnh báo trước.'),
    ('Mì Ramen thịt xá xíu',           'minh.nguyen@culinova.vn', 5, 'Nước dùng nước tương thanh đậm, trứng lòng đào chuẩn vị quán Nhật mà chi phí chỉ bằng một nửa.'),
    ('Mì Ramen thịt xá xíu',           'thao.le@culinova.vn',     4, 'Sợi mì dai ngon, chỉ cần lưu ý luộc mì đúng thời gian để không bị nhũn.'),
    ('Mì Ý sốt bò bằm Bolognese',      'anh.pham@culinova.vn',    5, 'Sốt cà chua tươi hầm thịt bò sánh mịn, không bị ngấy, cả nhà mình ai cũng khen.'),
    ('Mì Ý sốt bò bằm Bolognese',      'huy.pham@culinova.vn',    4, 'Dễ nấu cho bữa tối nhanh gọn, thêm chút phô mai bào bên trên sẽ còn thơm hơn nữa.'),
    ('Bít tết bò khoai tây áp chảo',   'duc.vo@culinova.vn',      5, 'Canh áp chảo mỗi mặt 2 phút rồi để thịt nghỉ 5 phút giữ nước ngọt xuất sắc, đáng đồng tiền.'),
    ('Salad ức gà dầu giấm lành mạnh', 'lan.tran@culinova.vn',    5, 'Món eat clean chân ái cho dân văn phòng, ức gà áp chảo mềm không bị khô, giá cực kỳ hợp lý.'),
    ('Salad ức gà dầu giấm lành mạnh', 'thao.le@culinova.vn',     4, 'Rất nhẹ bụng cho bữa tối, mình thêm chút hạt tiêu đen và giấm táo ăn vừa miệng.'),
    ('Cà phê sữa đá Sài Gòn',          'huy.pham@culinova.vn',    5, 'Pha phin đúng tỷ lệ đậm đà tỉnh táo cả sáng, tự pha tiết kiệm hơn nửa giá ngoài quán.'),
    ('Cà phê sữa đá Sài Gòn',          'minh.nguyen@culinova.vn', 4, 'Thơm béo chuẩn gu Sài Gòn, web hiện cảnh báo caffeine và dạ dày rất hữu ích.'),
    ('Trà đào cam sả thanh mát',       'thao.le@culinova.vn',     5, 'Vị trà thanh mát, hệ thống cảnh báo họ cam quýt rất rõ ràng cho người dị ứng.'),
    ('Trà đào cam sả thanh mát',       'anh.pham@culinova.vn',    4, 'Sả đập dập ủ cùng hồng trà thơm dịu, giải nhiệt buổi trưa rất tuyệt.'),
    ('Matcha Latte sữa tươi',          'anh.pham@culinova.vn',    5, 'Đánh bột matcha với nước ấm 75 độ không bị vón cục, thơm dịu mà không quá ngọt.'),
    ('Trà sữa trân châu đường đen',    'thao.le@culinova.vn',     4, 'Trân châu đường đen nấu dẻo thơm, tự pha kiểm soát được lượng đường rất yên tâm.'),
    ('Trà sữa trân châu đường đen',    'lan.tran@culinova.vn',    3, 'Ngon béo nhưng hơi nhiều đường với người cần kiêng ngọt, nên giảm lượng đường đen một chút.')
) AS v(dish_name, user_email, rating, comment)
JOIN dishes d ON d.name = v.dish_name
JOIN users  u ON u.email = v.user_email
ON CONFLICT (dish_id, user_id) WHERE parent_id IS NULL DO NOTHING;

-- Bình luận trả lời (Reply cấp 1, rating = NULL) của tác giả món ăn (6 phản hồi)
INSERT INTO dish_reviews (dish_id, user_id, parent_id, rating, comment)
SELECT root.dish_id, author.id, root.id, NULL, v.reply_comment
FROM (VALUES
    ('Phở bò tái',                  'huy.pham@culinova.vn',    'Cảm ơn góp ý của bạn! Bếp Culinova đã ghi nhận và sẽ bổ sung mẹo ninh xương nhanh mà vẫn ngọt nước.'),
    ('Bún chả Hà Nội',              'thao.le@culinova.vn',     'Cảm ơn Thảo đã chia sẻ! Định lượng hiện tại tính cho 1 phần ăn chuẩn, nếu nấu cho 2 người bạn có thể nhân đôi lượng thịt ba chỉ nhé.'),
    ('Cơm tấm sườn trứng',          'minh.nguyen@culinova.vn', 'Cảm ơn Minh góp ý rất thực tế! Công thức gốc theo gu miền Nam nên hơi ngọt, bạn có thể giảm một nửa mật ong và tăng chút nước mắm nhé.'),
    ('Bún bò Huế cay nồng',         'lan.tran@culinova.vn',    'Cảm ơn Lan! Với người nhạy cảm dạ dày, bếp khuyên tách riêng sa tế để gia giảm theo khẩu vị từng người khi ăn ạ.'),
    ('Trà sữa trân châu đường đen', 'lan.tran@culinova.vn',    'Cảm ơn phản hồi của Lan! Bạn có thể dùng sữa tươi không đường và giảm 30% lượng đường đen khi áo trân châu để thanh vị hơn nhé.'),
    ('Mì Ramen thịt xá xíu',        'minh.nguyen@culinova.vn', 'Cảm ơn Minh đã ủng hộ! Rất vui vì công thức giúp bạn nấu được tô Ramen ngon chuẩn vị mà vẫn tiết kiệm chi phí.')
) AS v(dish_name, reviewer_email, reply_comment)
JOIN dishes d ON d.name = v.dish_name
JOIN users author ON author.id = d.author_id
JOIN users reviewer ON reviewer.email = v.reviewer_email
JOIN dish_reviews root
    ON root.dish_id = d.id
   AND root.user_id = reviewer.id
   AND root.parent_id IS NULL
WHERE NOT EXISTS (
    SELECT 1 FROM dish_reviews child
    WHERE child.parent_id = root.id AND child.user_id = author.id
);

-- 5 đánh giá trải nghiệm trang web (3 đánh giá nổi bật is_featured = TRUE cho Trang chủ)
INSERT INTO site_reviews (user_id, rating, tags, comment, is_featured)
SELECT u.id, v.rating, v.tags::jsonb, v.comment, v.is_featured
FROM (VALUES
    ('minh.nguyen@culinova.vn', 5, '["Tiết kiệm ngân sách", "Gợi ý tự nấu chuẩn"]', 'Tính toán chi phí từng nguyên liệu rất sát thực tế, giúp sinh viên tiết kiệm hẳn tiền ăn mỗi tuần.', TRUE),
    ('lan.tran@culinova.vn',    5, '["Lọc dị ứng chuẩn", "Dễ sử dụng"]',            'Mình bị dị ứng hải sản và người nhà tiểu đường, bộ lọc của Culinova loại món cực kỳ yên tâm và dễ thao tác.', TRUE),
    ('thao.le@culinova.vn',     4, '["Giao diện đẹp", "Vòng quay thú vị"]',          'Màu sắc ấm áp dễ nhìn, tính năng quay ngẫu nhiên giải quyết đúng nỗi khổ hôm nay ăn gì.', TRUE),
    ('duc.vo@culinova.vn',      5, '["Công thức dễ hiểu", "So sánh giá thông minh"]','So sánh trực tiếp giá tự nấu và đi ăn ngoài rất trực quan, giúp mình cân đối chi tiêu ăn uống hàng ngày.', FALSE),
    ('anh.pham@culinova.vn',    4, '["Đa dạng món Á-Âu", "Cảnh báo bệnh lý"]',       'Kho món ăn và đồ uống phong phú, đặc biệt thích phần cảnh báo nguyên liệu chi tiết theo hồ sơ sức khỏe.', FALSE)
) AS v(user_email, rating, tags, comment, is_featured)
JOIN users u ON u.email = v.user_email
ON CONFLICT (user_id) DO NOTHING;

-- 6.5. Đồng bộ lại avg_rating và review_count cho toàn bộ bảng dishes
UPDATE dishes AS d
SET
    avg_rating   = COALESCE(agg.avg_rating, 0.00),
    review_count = COALESCE(agg.review_count, 0)
FROM (
    SELECT
        d2.id AS dish_id,
        ROUND(AVG(r.rating)::numeric, 2)::DECIMAL(3, 2) AS avg_rating,
        COUNT(r.id)::INT AS review_count
    FROM dishes d2
    LEFT JOIN dish_reviews r
        ON r.dish_id = d2.id
       AND r.parent_id IS NULL
       AND r.is_hidden = FALSE
    GROUP BY d2.id
) AS agg
WHERE d.id = agg.dish_id;



