-- ============================================================================
-- CULINOVA — Dữ liệu Seed chuẩn (40 Món ăn Việt-Á-Âu & Đồ uống)
-- Idempotent: có thể chạy lại an toàn mà không nhân bản dữ liệu
-- ============================================================================

-- 1. Tài khoản hệ thống Culinova (tác giả bộ dữ liệu chuẩn)
INSERT INTO users (email, password_hash, full_name, role, auth_provider, preferred_currency, is_verified, is_active)
VALUES ('culinova@culinova.vn', NULL, 'Culinova Kitchen', 'ADMIN', 'LOCAL', 'VND', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

-- 2. Danh mục 50 nguyên liệu chuẩn (giá tham khảo VNĐ)
INSERT INTO ingredients (name, category, default_unit, reference_price_vnd) VALUES
    -- Thịt & Trứng
    ('Thịt bò tái', 'Thịt', 'g', 28000),
    ('Thịt bò bằm', 'Thịt', 'g', 24000),
    ('Thịt bò thăn', 'Thịt', 'g', 55000),
    ('Thịt heo ba chỉ', 'Thịt', 'g', 18000),
    ('Sườn non heo', 'Thịt', 'g', 26000),
    ('Thịt gà ta', 'Thịt', 'g', 20000),
    ('Ức gà phi lê', 'Thịt', 'g', 16000),
    ('Chả lụa / Giò', 'Thịt', 'g', 12000),
    ('Trứng gà', 'Trứng', 'quả', 4000),
    -- Hải sản
    ('Tôm tươi', 'Hải sản', 'g', 25000),
    ('Mực tươi', 'Hải sản', 'g', 24000),
    ('Cá lóc phi lê', 'Hải sản', 'g', 22000),
    -- Tinh bột & Bún phở
    ('Bánh phở tươi', 'Tinh bột', 'g', 7000),
    ('Bún tươi', 'Tinh bột', 'g', 6000),
    ('Gạo / Cơm trắng', 'Tinh bột', 'bát', 5000),
    ('Bánh mì ổ', 'Tinh bột', 'ổ', 5000),
    ('Mì Ý Spaghetti', 'Tinh bột', 'g', 10000),
    ('Mì Ramen tươi', 'Tinh bột', 'g', 12000),
    ('Bánh phở khô Pad Thai', 'Tinh bột', 'g', 9000),
    ('Đế bánh Pizza', 'Tinh bột', 'cái', 20000),
    ('Rong biển lá', 'Đồ khô', 'lá', 6000),
    ('Bánh tráng cuốn', 'Đồ khô', 'xấp', 5000),
    -- Rau củ & Đậu
    ('Cà chua', 'Rau củ', 'quả', 4000),
    ('Xà lách & Rau sống', 'Rau củ', 'g', 6000),
    ('Hành lá & Ngò rí', 'Rau củ', 'bó', 3000),
    ('Nấm mỡ / Nấm đùi gà', 'Rau củ', 'g', 12000),
    ('Khoai tây & Cà rốt', 'Rau củ', 'g', 8000),
    ('Bơ sáp chín', 'Trái cây', 'quả', 15000),
    ('Kimchi cải thảo', 'Rau củ', 'g', 10000),
    ('Đậu hũ non', 'Đậu & Hạt', 'bìa', 6000),
    ('Đậu phộng rang', 'Đậu & Hạt', 'g', 5000),
    ('Hạnh nhân & Óc chó', 'Đậu & Hạt', 'g', 18000),
    ('Hạt đậu nành', 'Đậu & Hạt', 'g', 7000),
    ('Hạt mè đen', 'Đậu & Hạt', 'g', 5000),
    -- Gia vị
    ('Nước mắm', 'Gia vị', 'thìa', 2000),
    ('Mắm tôm', 'Gia vị', 'thìa', 3000),
    ('Nước tương', 'Gia vị', 'thìa', 2000),
    ('Ớt sa tế / Ớt tươi', 'Gia vị', 'thìa', 3000),
    ('Muối & Hạt nêm', 'Gia vị', 'thìa', 1500),
    ('Dầu ăn & Dầu ô liu', 'Gia vị', 'thìa', 3000),
    ('Sốt cà ri Nhật', 'Gia vị', 'viên', 12000),
    -- Sữa & Phô mai
    ('Sữa tươi không đường', 'Sữa', 'ml', 9000),
    ('Sữa đặc có đường', 'Sữa', 'thìa', 5000),
    ('Kem tươi whipping', 'Sữa', 'ml', 15000),
    ('Phô mai mozzarella', 'Sữa', 'g', 16000),
    -- Pha chế & Trái cây
    ('Cà phê rang xay', 'Pha chế', 'g', 7000),
    ('Bột Matcha Nhật', 'Pha chế', 'g', 14000),
    ('Trà đen / Hồng trà', 'Pha chế', 'túi', 6000),
    ('Đào ngâm & Sả tươi', 'Pha chế', 'phần', 12000),
    ('Trân châu đường đen', 'Pha chế', 'g', 10000),
    ('Đường trắng / Đường đen', 'Pha chế', 'g', 3000),
    ('Cam tươi', 'Trái cây', 'quả', 12000),
    ('Quất (tắc) & Mật ong', 'Trái cây', 'phần', 8000),
    ('Chanh tươi', 'Trái cây', 'quả', 3000),
    ('Hoa cúc khô & Táo đỏ', 'Pha chế', 'phần', 10000),
    ('Dưa hấu & Lá bạc hà', 'Trái cây', 'phần', 10000)
ON CONFLICT (name) DO NOTHING;

-- 3. Gắn nhãn sức khỏe (FORBIDDEN cho ALLERGY, WARNING cho CONDITION)
INSERT INTO ingredient_health_tags (ingredient_id, health_tag_id, severity)
SELECT i.id, t.id, v.sev::severity_level
FROM (VALUES
    -- Hải sản (ALLERGY -> FORBIDDEN)
    ('Tôm tươi', 'Hải sản', 'FORBIDDEN'),
    ('Mực tươi', 'Hải sản', 'FORBIDDEN'),
    ('Cá lóc phi lê', 'Hải sản', 'FORBIDDEN'),
    ('Nước mắm', 'Hải sản', 'FORBIDDEN'),
    ('Mắm tôm', 'Hải sản', 'FORBIDDEN'),
    -- Đậu phộng (ALLERGY -> FORBIDDEN)
    ('Đậu phộng rang', 'Đậu phộng', 'FORBIDDEN'),
    -- Trứng (ALLERGY -> FORBIDDEN)
    ('Trứng gà', 'Trứng', 'FORBIDDEN'),
    -- Sữa / Lactose (ALLERGY -> FORBIDDEN)
    ('Sữa tươi không đường', 'Sữa / Lactose', 'FORBIDDEN'),
    ('Sữa đặc có đường', 'Sữa / Lactose', 'FORBIDDEN'),
    ('Kem tươi whipping', 'Sữa / Lactose', 'FORBIDDEN'),
    ('Phô mai mozzarella', 'Sữa / Lactose', 'FORBIDDEN'),
    -- Các loại hạt (ALLERGY -> FORBIDDEN)
    ('Hạnh nhân & Óc chó', 'Các loại hạt', 'FORBIDDEN'),
    ('Hạt mè đen', 'Các loại hạt', 'FORBIDDEN'),
    -- Đậu nành (ALLERGY -> FORBIDDEN)
    ('Đậu hũ non', 'Đậu nành', 'FORBIDDEN'),
    ('Hạt đậu nành', 'Đậu nành', 'FORBIDDEN'),
    ('Nước tương', 'Đậu nành', 'FORBIDDEN'),
    -- Trái cây họ cam quýt (ALLERGY -> FORBIDDEN)
    ('Cam tươi', 'Trái cây họ cam quýt', 'FORBIDDEN'),
    ('Quất (tắc) & Mật ong', 'Trái cây họ cam quýt', 'FORBIDDEN'),
    ('Chanh tươi', 'Trái cây họ cam quýt', 'FORBIDDEN'),
    -- Caffeine (ALLERGY -> FORBIDDEN)
    ('Cà phê rang xay', 'Caffeine', 'FORBIDDEN'),
    ('Bột Matcha Nhật', 'Caffeine', 'FORBIDDEN'),
    ('Trà đen / Hồng trà', 'Caffeine', 'FORBIDDEN'),
    -- Gout (CONDITION -> WARNING)
    ('Thịt bò tái', 'Gout', 'WARNING'),
    ('Thịt bò bằm', 'Gout', 'WARNING'),
    ('Thịt bò thăn', 'Gout', 'WARNING'),
    ('Thịt heo ba chỉ', 'Gout', 'WARNING'),
    ('Sườn non heo', 'Gout', 'WARNING'),
    ('Tôm tươi', 'Gout', 'WARNING'),
    ('Mực tươi', 'Gout', 'WARNING'),
    -- Tiểu đường (CONDITION -> WARNING)
    ('Đường trắng / Đường đen', 'Tiểu đường', 'WARNING'),
    ('Trân châu đường đen', 'Tiểu đường', 'WARNING'),
    ('Sữa đặc có đường', 'Tiểu đường', 'WARNING'),
    ('Đào ngâm & Sả tươi', 'Tiểu đường', 'WARNING'),
    ('Gạo / Cơm trắng', 'Tiểu đường', 'WARNING'),
    -- Dạ dày (CONDITION -> WARNING)
    ('Ớt sa tế / Ớt tươi', 'Dạ dày', 'WARNING'),
    ('Kimchi cải thảo', 'Dạ dày', 'WARNING'),
    ('Cà phê rang xay', 'Dạ dày', 'WARNING'),
    ('Cam tươi', 'Dạ dày', 'WARNING'),
    ('Quất (tắc) & Mật ong', 'Dạ dày', 'WARNING'),
    ('Chanh tươi', 'Dạ dày', 'WARNING'),
    -- Cao huyết áp (CONDITION -> WARNING)
    ('Nước mắm', 'Cao huyết áp', 'WARNING'),
    ('Mắm tôm', 'Cao huyết áp', 'WARNING'),
    ('Nước tương', 'Cao huyết áp', 'WARNING'),
    ('Cà phê rang xay', 'Cao huyết áp', 'WARNING'),
    ('Muối & Hạt nêm', 'Cao huyết áp', 'WARNING')
) AS v(ing_name, tag_name, sev)
JOIN ingredients i ON i.name = v.ing_name
JOIN health_tags t ON t.name = v.tag_name
ON CONFLICT (ingredient_id, health_tag_id) DO NOTHING;

-- 4. Seed 40 Món ăn (Việt-Á-Âu) & Đồ uống + dish_ingredients
DO $$
DECLARE
    sys_author_id BIGINT;
    existing_count INT;
    d_id BIGINT;
BEGIN
    SELECT id INTO sys_author_id FROM users WHERE email = 'culinova@culinova.vn';
    SELECT COUNT(*) INTO existing_count FROM dishes WHERE author_id = sys_author_id;
    IF existing_count >= 40 THEN
        RAISE NOTICE 'Seed 40 dishes already exists (%), skipping.', existing_count;
        RETURN;
    END IF;

    -- Helper macro via temp table for clean insertion
    CREATE TEMP TABLE tmp_seed_dishes (
        code TEXT,
        item_type VARCHAR(10),
        name VARCHAR(200),
        cuisine cuisine_type,
        mode dish_mode,
        cook_price DECIMAL(12,2),
        eat_min DECIMAL(12,2),
        eat_max DECIMAL(12,2),
        prep INT,
        is_rep BOOLEAN,
        steps JSONB
    ) ON COMMIT DROP;

    INSERT INTO tmp_seed_dishes VALUES
    -- ================= 14 MÓN VIỆT (FOOD) =================
    ('V01','FOOD','Phở bò tái','VIET','BOTH',42000,45000,65000,35,TRUE,'["Ninh nước dùng thơm gừng nướng và quế hồi","Chần bánh phở và xếp thịt bò tái thái mỏng","Chan nước dùng nóng, rắc hành lá ngò rí"]'),
    ('V02','FOOD','Bún chả Hà Nội','VIET','BOTH',38000,40000,55000,30,TRUE,'["Ướp thịt ba chỉ với hành tỏi và gia vị, nướng vàng","Pha nước chấm chua ngọt hài hòa","Ăn kèm bún tươi và rau sống"]'),
    ('V03','FOOD','Cơm tấm sườn trứng','VIET','BOTH',36000,40000,60000,30,TRUE,'["Ướp sườn nướng mật ong cho thơm mềm","Chiên trứng ốp la lòng đào","Dọn cùng cơm trắng và cà chua dưa leo"]'),
    ('V04','FOOD','Bánh mì ốp la pate','VIET','BOTH',18000,20000,30000,10,TRUE,'["Chiên 2 trứng ốp la vừa chín tới","Làm nóng giòn ổ bánh mì","Kẹp trứng, rau ngò và rắc chút tiêu"]'),
    ('V05','FOOD','Bún bò Huế cay nồng','VIET','BOTH',45000,45000,65000,40,TRUE,'["Hầm xương với sả đập dập và sa tế ớt","Trụng bún và xếp thịt bò, chả lụa","Chan nước dùng đậm đà, thêm rau sống"]'),
    ('V06','FOOD','Cơm chiên hải sản','VIET','BOTH',44000,50000,75000,20,FALSE,'["Xào săn tôm và mực tươi với tỏi","Đảo cơm nguội cùng trứng gà cho tơi hạt","Trộn hải sản, hành lá và nêm vừa ăn"]'),
    ('V07','FOOD','Trứng chiên cà chua','VIET','COOK',22000,30000,40000,15,TRUE,'["Rửa sạch cà chua, thái hạt lựu và hành lá cắt nhỏ","Đánh tan 3 quả trứng cùng chút muối tiêu","Phi thơm xào mềm cà chua rồi đổ trứng chiên chín vàng"]'),
    ('V08','FOOD','Canh chua cá lóc','VIET','BOTH',40000,45000,65000,25,FALSE,'["Rửa sạch cá lóc, đun sôi nước với cà chua","Thả cá vào nấu chín vừa tới","Nêm chua ngọt dịu và rắc hành ngò"]'),
    ('V09','FOOD','Phở gà ta thanh ngọt','VIET','BOTH',36000,40000,55000,30,TRUE,'["Luộc gà ta với gừng nướng, xé miếng vừa ăn","Chần bánh phở mềm dai","Chan nước dùng trong ngọt, thêm hành lá"]'),
    ('V10','FOOD','Bún đậu mắm tôm','VIET','BOTH',35000,40000,60000,20,FALSE,'["Chiên giòn đậu hũ non và luộc thịt ba chỉ","Đánh bông mắm tôm với chanh ớt","Bày mẹt cùng bún tươi, chả và rau sống"]'),
    ('V11','FOOD','Gỏi cuốn tôm thịt','VIET','BOTH',32000,35000,50000,20,FALSE,'["Luộc chín tôm tươi và thịt ba chỉ thái mỏng","Cuốn bánh tráng cùng bún, rau sống, tôm thịt","Chấm cùng nước tương đậu phộng béo bùi"]'),
    ('V12','FOOD','Cháo sườn nóng hổi','VIET','BOTH',28000,25000,40000,35,FALSE,'["Ninh sườn non mềm ngọt cùng gạo vỡ","Nêm nhẹ muối hạt nêm cho thanh vị","Múc ra tô nóng, rắc hành lá tiêu xay"]'),
    ('V13','FOOD','Thịt kho trứng cút kiểu nhà','VIET','COOK',34000,40000,55000,35,FALSE,'["Áp chảo thịt ba chỉ săn cạnh","Kho liu riu cùng trứng luộc và nước dừa","Dùng nóng kèm cơm trắng"]'),
    ('V14','FOOD','Bún thịt nướng kiểu nhà','VIET','BOTH',38000,40000,55000,25,FALSE,'["Nướng thịt ba chỉ thơm lừng trên chảo gang","Xếp bún tươi, rau sống và thịt nướng vào tô","Rắc đậu phộng rang giòn và chan sốt"]'),

    -- ================= 8 MÓN Á (FOOD) =================
    ('A01','FOOD','Kimbap cuộn trứng thanh đạm','ASIA','BOTH',30000,35000,55000,20,TRUE,'["Trải lá rong biển và dàn đều cơm trộn dầu mè","Xếp trứng chiên, cà rốt, rau xanh lên giữa","Cuộn chặt tay và cắt khoanh vừa ăn"]'),
    ('A02','FOOD','Mì Ramen thịt xá xíu','ASIA','BOTH',48000,65000,110000,30,TRUE,'["Đun nước dùng đậm vị từ xương và nước tương","Luộc mì Ramen tươi vừa chín tới","Xếp thịt heo, trứng lòng đào và hành lá"]'),
    ('A03','FOOD','Cơm cà ri Nhật Bản','ASIA','BOTH',42000,55000,85000,30,TRUE,'["Xào mềm khoai tây, cà rốt và ức gà","Hòa tan viên sốt cà ri Nhật đến khi sánh mịn","Chan sốt cà ri nóng lên cơm trắng"]'),
    ('A04','FOOD','Pad Thai tôm đậu phộng','ASIA','BOTH',46000,55000,85000,20,FALSE,'["Ngâm mềm bánh phở khô Pad Thai","Xào nhanh tôm tươi, trứng gà cùng sốt me","Trộn phở và rắc đậu phộng rang giã dập"]'),
    ('A05','FOOD','Mì cay hải sản Hàn Quốc','ASIA','BOTH',50000,55000,79000,20,FALSE,'["Nấu nước dùng cay cùng kimchi cải thảo và ớt sa tế","Cho tôm, mực, nấm và mì vào nấu sôi","Thưởng thức nóng kèm hành lá"]'),
    ('A06','FOOD','Đậu hũ sốt Tứ Xuyên','ASIA','COOK',32000,45000,65000,20,FALSE,'["Xào thơm thịt bằm với ớt sa tế và nước tương","Cho đậu hũ non cắt vuông vào om nhẹ tay","Tạo độ sánh nhẹ, rắc hành lá dùng với cơm"]'),
    ('A07','FOOD','Cơm trộn Bibimbap Hàn Quốc','ASIA','BOTH',40000,55000,85000,25,FALSE,'["Chuẩn bị cơm nóng, rau củ xào và kimchi","Chiên trứng ốp la đặt lên trên cùng","Thêm sốt cay nhẹ và trộn đều trước khi ăn"]'),
    ('A08','FOOD','Cơm gà sốt Teriyaki','ASIA','BOTH',36000,45000,70000,20,TRUE,'["Áp chảo ức gà vàng hai mặt","Rim gà với nước tương và chút mật ong cho bóng đẹp","Thái lát xếp lên cơm nóng kèm rau xanh"]'),

    -- ================= 6 MÓN ÂU (FOOD) =================
    ('E01','FOOD','Mì Ý sốt bò bằm Bolognese','EUROPE','BOTH',46000,60000,95000,25,TRUE,'["Luộc mì Spaghetti chín vừa (al dente)","Xào thịt bò bằm cùng cà chua tươi hầm sánh","Trộn mì với sốt nóng và rắc tiêu đen"]'),
    ('E02','FOOD','Mì Ý sốt kem nấm béo ngậy','EUROPE','BOTH',48000,65000,99000,20,TRUE,'["Luộc mì Spaghetti giữ lại chút nước luộc","Xào thơm nấm đùi gà rồi đổ kem tươi whipping","Trộn đều mì với sốt kem mịn và rau thơm"]'),
    ('E03','FOOD','Bít tết bò khoai tây áp chảo','EUROPE','BOTH',72000,110000,180000,20,TRUE,'["Áp chảo thịt bò thăn nhiệt cao mỗi mặt 2 phút","Nghỉ thịt 5 phút cho giữ nước ngọt","Ăn kèm khoai tây áp chảo và xà lách"]'),
    ('E04','FOOD','Salad ức gà dầu giấm lành mạnh','EUROPE','BOTH',32000,45000,75000,15,TRUE,'["Áp chảo ức gà chín mềm, thái lát","Rửa ráo xà lách và cà chua bi","Trộn nhẹ với dầu ô liu và chút muối tiêu"]'),
    ('E05','FOOD','Pizza hải sản phô mai','EUROPE','BOTH',68000,99000,165000,25,FALSE,'["Phết sốt cà chua lên đế bánh Pizza","Xếp tôm, mực và phủ phô mai mozzarella","Nướng ở 220°C trong 12 phút đến khi phô mai tan chảy"]'),
    ('E06','FOOD','Bánh mì bơ trứng chần Avocado Toast','EUROPE','BOTH',35000,55000,85000,12,FALSE,'["Nướng giòn lát bánh mì","Nghiền mịn bơ sáp với chút muối tiêu","Đặt trứng chần lên trên và thưởng thức"]'),

    -- ================= 12 ĐỒ UỐNG (DRINK) =================
    ('D01','DRINK','Cà phê sữa đá Sài Gòn','VIET','BOTH',14000,20000,39000,5,TRUE,'["Pha phin cà phê rang xay lấy nước cốt đậm","Cho sữa đặc có đường vào ly, khuấy đều","Thêm đá viên và thưởng thức"]'),
    ('D02','DRINK','Bạc xỉu đá béo thơm','VIET','BOTH',18000,25000,45000,5,TRUE,'["Pha sữa đặc cùng sữa tươi không đường","Đánh bọt nhẹ lớp cà phê cốt đổ lên trên","Khuấy nhẹ với đá viên mát lạnh"]'),
    ('D03','DRINK','Trà đào cam sả thanh mát','VIET','BOTH',22000,30000,55000,10,TRUE,'["Ủ hồng trà với sả đập dập","Thêm lát cam tươi và đào ngâm giòn","Lắc đều với đá viên"]'),
    ('D04','DRINK','Matcha Latte sữa tươi','ASIA','BOTH',26000,38000,65000,8,TRUE,'["Đánh tan bột Matcha Nhật với nước ấm 75°C","Rót sữa tươi không đường vào ly đá","Đổ lớp Matcha xanh mịn lên trên"]'),
    ('D05','DRINK','Trà sữa trân châu đường đen','ASIA','BOTH',24000,32000,59000,15,TRUE,'["Ủ trà đen thơm đậm rồi pha sữa tươi","Nấu trân châu đường đen dẻo thơm","Rót trà sữa lên lớp trân châu nóng và đá"]'),
    ('D06','DRINK','Sữa đậu nành mè đen ấm bụng','VIET','BOTH',15000,15000,30000,15,TRUE,'["Xay nhuyễn hạt đậu nành đã ngâm cùng mè đen","Lọc mịn và nấu sôi nhẹ khuấy đều tay","Uống nóng hoặc thêm đá tùy thích"]'),
    ('D07','DRINK','Nước ép cam tươi nguyên chất','OTHER','BOTH',18000,25000,45000,5,TRUE,'["Chọn cam tươi mọng nước, cắt đôi vắt lấy nước","Giữ nguyên vị tự nhiên không thêm đường","Thưởng thức ngay cùng chút đá mát"]'),
    ('D08','DRINK','Sinh tố bơ sữa đặc béo mịn','VIET','BOTH',24000,30000,50000,8,FALSE,'["Nạo thịt bơ sáp chín cho vào máy xay","Thêm sữa đặc, sữa tươi và đá bào","Xay nhuyễn mịn đến khi sánh đặc"]'),
    ('D09','DRINK','Sữa hạt hạnh nhân óc chó','EUROPE','BOTH',25000,35000,60000,15,FALSE,'["Ngâm mềm hạnh nhân và óc chó","Xay nhuyễn với nước lọc và rây mịn","Làm ấm nhẹ hoặc ướp lạnh trước khi uống"]'),
    ('D10','DRINK','Trà tắc mật ong giải nhiệt','VIET','BOTH',14000,15000,30000,5,FALSE,'["Ủ trà nhẹ, để nguội bớt","Vắt quất tươi và hòa cùng mật ong nguyên chất","Thêm đá viên và lát tắc trang trí"]'),
    ('D11','DRINK','Trà hoa cúc táo đỏ an thần','ASIA','BOTH',16000,25000,45000,8,TRUE,'["Tráng nhanh hoa cúc khô và táo đỏ thái lát","Hãm nước sôi 90°C trong 5 phút","Thưởng thức nóng hoặc ướp lạnh không caffeine"]'),
    ('D12','DRINK','Nước ép dưa hấu bạc hà','OTHER','BOTH',16000,22000,40000,5,TRUE,'["Cắt miếng dưa hấu bỏ hạt, ép lấy nước tươi","Vò nhẹ vài lá bạc hà thả vào ly","Thêm đá viên — mát lành, không chất dị ứng"]');

    -- Insert dishes & keep mapping code -> dish_id
    CREATE TEMP TABLE tmp_dish_map (code TEXT, dish_id BIGINT) ON COMMIT DROP;

    FOR d_id IN SELECT 1 LOOP END LOOP;

    WITH inserted AS (
        INSERT INTO dishes (
            author_id, item_type, name, cuisine_type, mode,
            estimated_cook_price_vnd, eat_out_min_price_vnd, eat_out_max_price_vnd,
            prep_time_mins, instructions, is_representative, status
        )
        SELECT
            sys_author_id, item_type, name, cuisine, mode,
            cook_price, eat_min, eat_max,
            prep, steps, is_rep, 'APPROVED'::dish_status
        FROM tmp_seed_dishes
        RETURNING id, name
    )
    INSERT INTO tmp_dish_map (code, dish_id)
    SELECT t.code, i.id
    FROM tmp_seed_dishes t
    JOIN inserted i ON i.name = t.name;

    -- Insert dish_ingredients mapping for all 40 dishes
    INSERT INTO dish_ingredients (dish_id, ingredient_id, quantity, unit, estimated_price_vnd)
    SELECT m.dish_id, ing.id, v.qty, v.unit, v.price
    FROM (VALUES
        -- V01 Phở bò tái
        ('V01','Thịt bò tái',120,'g',28000),('V01','Bánh phở tươi',150,'g',7000),('V01','Hành lá & Ngò rí',1,'bó',3000),('V01','Muối & Hạt nêm',1,'thìa',4000),
        -- V02 Bún chả Hà Nội
        ('V02','Thịt heo ba chỉ',150,'g',20000),('V02','Bún tươi',150,'g',6000),('V02','Xà lách & Rau sống',100,'g',6000),('V02','Nước mắm',2,'thìa',6000),
        -- V03 Cơm tấm sườn trứng
        ('V03','Sườn non heo',150,'g',24000),('V03','Gạo / Cơm trắng',1,'bát',5000),('V03','Trứng gà',1,'quả',4000),('V03','Cà chua',1,'quả',3000),
        -- V04 Bánh mì ốp la pate
        ('V04','Bánh mì ổ',1,'ổ',5000),('V04','Trứng gà',2,'quả',8000),('V04','Hành lá & Ngò rí',1,'bó',2000),('V04','Dầu ăn & Dầu ô liu',1,'thìa',3000),
        -- V05 Bún bò Huế cay nồng
        ('V05','Thịt bò tái',120,'g',25000),('V05','Chả lụa / Giò',60,'g',8000),('V05','Bún tươi',150,'g',6000),('V05','Ớt sa tế / Ớt tươi',1,'thìa',3000),('V05','Xà lách & Rau sống',80,'g',3000),
        -- V06 Cơm chiên hải sản
        ('V06','Tôm tươi',80,'g',18000),('V06','Mực tươi',60,'g',14000),('V06','Gạo / Cơm trắng',1,'bát',5000),('V06','Trứng gà',1,'quả',4000),('V06','Hành lá & Ngò rí',1,'bó',3000),
        -- V07 Trứng chiên cà chua
        ('V07','Trứng gà',3,'quả',12000),('V07','Cà chua',2,'quả',6000),('V07','Hành lá & Ngò rí',1,'bó',2000),('V07','Dầu ăn & Dầu ô liu',1,'thìa',2000),
        -- V08 Canh chua cá lóc
        ('V08','Cá lóc phi lê',150,'g',25000),('V08','Cà chua',2,'quả',6000),('V08','Hành lá & Ngò rí',1,'bó',3000),('V08','Nước mắm',1,'thìa',3000),('V08','Chanh tươi',1,'quả',3000),
        -- V09 Phở gà ta thanh ngọt
        ('V09','Thịt gà ta',150,'g',24000),('V09','Bánh phở tươi',150,'g',7000),('V09','Hành lá & Ngò rí',1,'bó',3000),('V09','Muối & Hạt nêm',1,'thìa',2000),
        -- V10 Bún đậu mắm tôm
        ('V10','Đậu hũ non',2,'bìa',10000),('V10','Thịt heo ba chỉ',100,'g',12000),('V10','Bún tươi',150,'g',6000),('V10','Mắm tôm',2,'thìa',4000),('V10','Xà lách & Rau sống',80,'g',3000),
        -- V11 Gỏi cuốn tôm thịt
        ('V11','Tôm tươi',80,'g',15000),('V11','Thịt heo ba chỉ',60,'g',7000),('V11','Bánh tráng cuốn',1,'xấp',4000),('V11','Xà lách & Rau sống',80,'g',3000),('V11','Đậu phộng rang',20,'g',3000),
        -- V12 Cháo sườn nóng hổi
        ('V12','Sườn non heo',120,'g',20000),('V12','Gạo / Cơm trắng',1,'bát',5000),('V12','Hành lá & Ngò rí',1,'bó',3000),
        -- V13 Thịt kho trứng cút kiểu nhà
        ('V13','Thịt heo ba chỉ',150,'g',20000),('V13','Trứng gà',2,'quả',8000),('V13','Nước mắm',2,'thìa',3000),('V13','Đường trắng / Đường đen',10,'g',3000),
        -- V14 Bún thịt nướng kiểu nhà
        ('V14','Thịt heo ba chỉ',150,'g',22000),('V14','Bún tươi',150,'g',6000),('V14','Xà lách & Rau sống',80,'g',5000),('V14','Đậu phộng rang',20,'g',5000),

        -- A01 Kimbap cuộn trứng
        ('A01','Rong biển lá',2,'lá',8000),('A01','Gạo / Cơm trắng',1,'bát',6000),('A01','Trứng gà',2,'quả',8000),('A01','Khoai tây & Cà rốt',80,'g',5000),('A01','Hạt mè đen',10,'g',3000),
        -- A02 Mì Ramen thịt xá xíu
        ('A02','Mì Ramen tươi',150,'g',14000),('A02','Thịt heo ba chỉ',120,'g',18000),('A02','Trứng gà',1,'quả',4000),('A02','Nước tương',2,'thìa',4000),('A02','Nấm mỡ / Nấm đùi gà',60,'g',8000),
        -- A03 Cơm cà ri Nhật Bản
        ('A03','Ức gà phi lê',120,'g',16000),('A03','Sốt cà ri Nhật',1,'viên',12000),('A03','Khoai tây & Cà rốt',120,'g',9000),('A03','Gạo / Cơm trắng',1,'bát',5000),
        -- A04 Pad Thai tôm đậu phộng
        ('A04','Bánh phở khô Pad Thai',120,'g',10000),('A04','Tôm tươi',100,'g',22000),('A04','Trứng gà',1,'quả',4000),('A04','Đậu phộng rang',30,'g',5000),('A04','Chanh tươi',1,'quả',5000),
        -- A05 Mì cay hải sản Hàn Quốc
        ('A05','Mì Ramen tươi',150,'g',12000),('A05','Tôm tươi',80,'g',16000),('A05','Mực tươi',60,'g',12000),('A05','Kimchi cải thảo',80,'g',7000),('A05','Ớt sa tế / Ớt tươi',1,'thìa',3000),
        -- A06 Đậu hũ sốt Tứ Xuyên
        ('A06','Đậu hũ non',2,'bìa',10000),('A06','Thịt bò bằm',80,'g',15000),('A06','Ớt sa tế / Ớt tươi',1,'thìa',3000),('A06','Nước tương',2,'thìa',4000),
        -- A07 Cơm trộn Bibimbap Hàn Quốc
        ('A07','Gạo / Cơm trắng',1,'bát',6000),('A07','Thịt bò bằm',80,'g',16000),('A07','Kimchi cải thảo',80,'g',8000),('A07','Trứng gà',1,'quả',4000),('A07','Xà lách & Rau sống',80,'g',6000),
        -- A08 Cơm gà sốt Teriyaki
        ('A08','Ức gà phi lê',150,'g',20000),('A08','Gạo / Cơm trắng',1,'bát',6000),('A08','Nước tương',2,'thìa',4000),('A08','Xà lách & Rau sống',80,'g',6000),

        -- E01 Mì Ý sốt bò bằm
        ('E01','Mì Ý Spaghetti',120,'g',12000),('E01','Thịt bò bằm',120,'g',24000),('E01','Cà chua',2,'quả',6000),('E01','Dầu ăn & Dầu ô liu',1,'thìa',4000),
        -- E02 Mì Ý sốt kem nấm
        ('E02','Mì Ý Spaghetti',120,'g',12000),('E02','Kem tươi whipping',100,'ml',18000),('E02','Nấm mỡ / Nấm đùi gà',100,'g',14000),('E02','Dầu ăn & Dầu ô liu',1,'thìa',4000),
        -- E03 Bít tết bò khoai tây
        ('E03','Thịt bò thăn',180,'g',56000),('E03','Khoai tây & Cà rốt',150,'g',10000),('E03','Dầu ăn & Dầu ô liu',2,'thìa',6000),
        -- E04 Salad ức gà dầu giấm
        ('E04','Ức gà phi lê',140,'g',18000),('E04','Xà lách & Rau sống',120,'g',8000),('E04','Cà chua',1,'quả',3000),('E04','Dầu ăn & Dầu ô liu',1,'thìa',3000),
        -- E05 Pizza hải sản phô mai
        ('E05','Đế bánh Pizza',1,'cái',20000),('E05','Phô mai mozzarella',80,'g',18000),('E05','Tôm tươi',70,'g',15000),('E05','Mực tươi',60,'g',12000),('E05','Cà chua',1,'quả',3000),
        -- E06 Bánh mì bơ trứng chần
        ('E06','Bánh mì ổ',1,'ổ',8000),('E06','Bơ sáp chín',1,'quả',16000),('E06','Trứng gà',2,'quả',8000),('E06','Dầu ăn & Dầu ô liu',1,'thìa',3000),

        -- D01 Cà phê sữa đá
        ('D01','Cà phê rang xay',25,'g',8000),('D01','Sữa đặc có đường',2,'thìa',6000),
        -- D02 Bạc xỉu đá
        ('D02','Sữa tươi không đường',120,'ml',8000),('D02','Sữa đặc có đường',2,'thìa',5000),('D02','Cà phê rang xay',15,'g',5000),
        -- D03 Trà đào cam sả
        ('D03','Trà đen / Hồng trà',1,'túi',6000),('D03','Đào ngâm & Sả tươi',1,'phần',10000),('D03','Cam tươi',0.5,'quả',6000),
        -- D04 Matcha Latte sữa tươi
        ('D04','Bột Matcha Nhật',8,'g',15000),('D04','Sữa tươi không đường',180,'ml',9000),('D04','Đường trắng / Đường đen',10,'g',2000),
        -- D05 Trà sữa trân châu đường đen
        ('D05','Trà đen / Hồng trà',1,'túi',6000),('D05','Sữa tươi không đường',150,'ml',8000),('D05','Trân châu đường đen',50,'g',10000),
        -- D06 Sữa đậu nành mè đen
        ('D06','Hạt đậu nành',60,'g',9000),('D06','Hạt mè đen',15,'g',6000),
        -- D07 Nước ép cam tươi
        ('D07','Cam tươi',2,'quả',18000),
        -- D08 Sinh tố bơ sữa đặc
        ('D08','Bơ sáp chín',1,'quả',14000),('D08','Sữa đặc có đường',2,'thìa',5000),('D08','Sữa tươi không đường',80,'ml',5000),
        -- D09 Sữa hạt hạnh nhân óc chó
        ('D09','Hạnh nhân & Óc chó',40,'g',22000),('D09','Đường trắng / Đường đen',5,'g',3000),
        -- D10 Trà tắc mật ong
        ('D10','Trà đen / Hồng trà',1,'túi',6000),('D10','Quất (tắc) & Mật ong',1,'phần',8000),
        -- D11 Trà hoa cúc táo đỏ
        ('D11','Hoa cúc khô & Táo đỏ',1,'phần',14000),('D11','Đường trắng / Đường đen',5,'g',2000),
        -- D12 Nước ép dưa hấu bạc hà
        ('D12','Dưa hấu & Lá bạc hà',1,'phần',16000)
    ) AS v(code, ing_name, qty, unit, price)
    JOIN tmp_dish_map m ON m.code = v.code
    JOIN ingredients ing ON ing.name = v.ing_name;
END $$;

-- Idempotent real food/drink photo mapping for all 40 seed dishes (40 unique real photos)
UPDATE dishes AS d
SET image_url = v.image_url
FROM (VALUES
    ('Phở bò tái', '/images/dishes/pho-bo.jpg'),
    ('Bún bò Huế cay nồng', '/images/dishes/bun-bo-hue.jpg'),
    ('Phở gà ta thanh ngọt', '/images/dishes/pho-ga.jpg'),
    ('Canh chua cá lóc', '/images/dishes/canh-chua-ca-loc.jpg'),
    ('Cháo sườn nóng hổi', '/images/dishes/chao-suon.jpg'),

    ('Bún chả Hà Nội', '/images/dishes/bun-cha.jpg'),
    ('Bún đậu mắm tôm', '/images/dishes/bun-dau-mam-tom.jpg'),
    ('Gỏi cuốn tôm thịt', '/images/dishes/goi-cuon.jpg'),
    ('Bún thịt nướng kiểu nhà', '/images/dishes/bun-thit-nuong.jpg'),

    ('Cơm tấm sườn trứng', '/images/dishes/com-tam.jpg'),
    ('Thịt kho trứng cút kiểu nhà', '/images/dishes/thit-kho-trung.jpg'),
    ('Cơm cà ri Nhật Bản', '/images/dishes/com-ca-ri-nhat.jpg'),
    ('Cơm trộn Bibimbap Hàn Quốc', '/images/dishes/bibimbap.jpg'),
    ('Cơm gà sốt Teriyaki', '/images/dishes/com-ga-teriyaki.jpg'),
    ('Bít tết bò khoai tây áp chảo', '/images/dishes/bit-tet-bo.jpg'),

    ('Bánh mì ốp la pate', '/images/dishes/banh-mi.jpg'),
    ('Trứng chiên cà chua', '/images/dishes/trung-chien-ca-chua.jpg'),
    ('Kimbap cuộn trứng thanh đạm', '/images/dishes/kimbap.jpg'),
    ('Bánh mì bơ trứng chần Avocado Toast', '/images/dishes/avocado-toast.jpg'),

    ('Cơm chiên hải sản', '/images/dishes/com-chien-hai-san.jpg'),
    ('Pad Thai tôm đậu phộng', '/images/dishes/pad-thai.jpg'),
    ('Đậu hũ sốt Tứ Xuyên', '/images/dishes/dau-hu-tu-xuyen.jpg'),

    ('Mì Ramen thịt xá xíu', '/images/dishes/ramen.jpg'),
    ('Mì cay hải sản Hàn Quốc', '/images/dishes/mi-cay-hai-san.jpg'),
    ('Mì Ý sốt bò bằm Bolognese', '/images/dishes/mi-y-bolognese.jpg'),
    ('Mì Ý sốt kem nấm béo ngậy', '/images/dishes/mi-y-kem-nam.jpg'),

    ('Salad ức gà dầu giấm lành mạnh', '/images/dishes/salad-uc-ga.jpg'),
    ('Pizza hải sản phô mai', '/images/dishes/pizza-hai-san.jpg'),

    ('Cà phê sữa đá Sài Gòn', '/images/dishes/ca-phe-sua-da.jpg'),
    ('Bạc xỉu đá béo thơm', '/images/dishes/bac-xiu.jpg'),
    ('Sữa đậu nành mè đen ấm bụng', '/images/dishes/sua-dau-nanh-me-den.jpg'),
    ('Sữa hạt hạnh nhân óc chó', '/images/dishes/sua-hat-hanh-nhan.jpg'),

    ('Matcha Latte sữa tươi', '/images/dishes/matcha-latte.jpg'),

    ('Trà đào cam sả thanh mát', '/images/dishes/tra-dao-cam-sa.jpg'),
    ('Trà tắc mật ong giải nhiệt', '/images/dishes/tra-tac-mat-ong.jpg'),
    ('Trà hoa cúc táo đỏ an thần', '/images/dishes/tra-hoa-cuc-tao-do.jpg'),

    ('Trà sữa trân châu đường đen', '/images/dishes/tra-sua-tran-chau.jpg'),

    ('Nước ép cam tươi nguyên chất', '/images/dishes/nuoc-ep-cam.jpg'),
    ('Nước ép dưa hấu bạc hà', '/images/dishes/nuoc-ep-dua-hau.jpg'),

    ('Sinh tố bơ sữa đặc béo mịn', '/images/dishes/sinh-to-bo.jpg')
) AS v(name, image_url)
WHERE d.name = v.name;

-- ============================================================================
-- 5. Seed Đánh giá Món ăn/Đồ uống, Phản hồi Tác giả & Đánh giá Trang web (Idempotent)
-- ============================================================================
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

-- Đồng bộ avg_rating và review_count cho toàn bộ bảng dishes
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


