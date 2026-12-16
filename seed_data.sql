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
    ('V01','FOOD','Phở bò tái','VIET','BOTH',42000,45000,65000,35,TRUE,'["Nướng sơ 1 củ gừng và 1 củ hành tím trên bếp 3–4 phút cho cháy xém cạnh và dậy mùi thơm; rang khô hoa hồi, quế thanh trên chảo lửa nhỏ khoảng 1 phút.","Nếu dùng xương hoặc nạm bò, chần nhanh qua nước sôi 3 phút rồi rửa sạch bọt bẩn để nước dùng trong không bị đục và hết mùi gây.","Cho khoảng 600–800ml nước (hoặc nước hầm xương) cùng gừng, hành nướng và quế hồi vào nồi, đun sôi rồi hạ lửa nhỏ liu riu ninh 18–20 phút cho tiết hết hương thơm.","Vớt bỏ xác gia vị thảo mộc, nêm nước dùng bằng 1 thìa muối/hạt nêm và chút nước mắm (hoặc đường phèn) cho vị ngọt thanh đậm đà rồi giữ sôi nhẹ trên bếp.","Thịt bò tái thấm khô, thái lát thật mỏng ngang thớ để khi chan nước dùng thịt mềm không bị dai; hành lá cắt khúc phần đầu và thái nhỏ phần lá cùng ngò rí.","Chần bánh phở tươi qua nước sôi khoảng 15–20 giây cho mềm tơi rồi vớt ra tô, xếp thịt bò tái và đầu hành lên trên.","Chỉnh bếp lên lửa lớn cho nước dùng sôi bùng lại (100°C), chan ngập lên mặt thịt bò để thịt chín tái hồng ngọt tự nhiên, rắc hành ngò và tiêu xay dùng nóng."]'),
    ('V02','FOOD','Bún chả Hà Nội','VIET','BOTH',38000,40000,55000,30,TRUE,'["Thịt ba chỉ rửa sạch, thấm khô, thái miếng vừa ăn (dày khoảng 0.5cm). Trộn ướp thịt với hành tỏi băm, 1 thìa nước mắm, chút đường và tiêu xay trong tối thiểu 15–20 phút để thịt thấm vị và lên màu đẹp.","Rửa sạch xà lách và rau sống, ngâm nước muối loãng 5 phút rồi vớt ra vẩy ráo hoàn toàn.","Pha nước chấm cân bằng: đun ấm 100ml nước lọc với 1.5 thìa đường và 1.5 thìa nước mắm cho tan, để nguội rồi thêm nước cốt chanh và tỏi ớt băm (chua ngọt thanh nhẹ vừa húp được).","Làm nóng vỉ nướng hoặc chảo gang ở lửa vừa, xếp thịt ba chỉ vào nướng/áp chảo mỗi mặt 3–4 phút (lật đều tay tránh cháy đường) đến khi thịt chín vàng xém cạnh và thơm phức.","Gắp chả nướng nóng vào bát nước chấm chua ngọt đã pha để thịt ngấm vị và giữ ấm.","Xếp bún tươi và rau sống ra đĩa, thưởng thức bằng cách gắp bún, rau chấm cùng bát nước mắm có thịt nướng."]'),
    ('V03','FOOD','Cơm tấm sườn trứng','VIET','BOTH',36000,40000,60000,30,TRUE,'["Sườn non heo rửa sạch, thấm thật khô, dùng sống dao dần nhẹ hai mặt và khứa vài đường ở viền mỡ để sườn không bị cong khi nướng.","Ướp sườn với hành tỏi băm, nước mắm, chút mật ong hoặc đường, tiêu và 1 thìa dầu ăn trong 15–20 phút cho thấm đều vào từng thớ thịt.","Làm nóng chảo (hoặc nồi chiên không dầu 180°C): nếu áp chảo, bật lửa vừa, áp mỗi mặt sườn khoảng 4–5 phút và phết nhẹ nước ướp còn dư cho vàng nâu bóng đẹp (hoặc nướng 180°C trong 12–15 phút, lật giữa giờ).","Trong lúc sườn nghỉ 2 phút cho dịu nước thịt, làm nóng chảo nhỏ với ít dầu ở lửa vừa-nhỏ, chiên 1 quả trứng gà ốp la trong 2–3 phút giữ lòng đỏ đào béo ngậy.","Cà chua rửa sạch thái lát tròn; hâm nóng cơm trắng tơi hạt rồi xới nén nhẹ ra đĩa.","Đặt sườn nướng, trứng ốp la và cà chua lên đĩa cơm, rưới thêm chút mỡ hành (nếu có) và chén nước mắm chua ngọt ăn kèm."]'),
    ('V04','FOOD','Bánh mì ốp la pate','VIET','BOTH',18000,20000,30000,10,TRUE,'["Làm nóng chảo với 1 thìa dầu ăn ở lửa vừa, đập 2 quả trứng gà vào chiên ốp la khoảng 2–3 phút cho lòng trắng chín giòn rìa mà lòng đỏ vẫn dẻo.","Nướng hoặc áp chảo sơ ổ bánh mì trong 1–2 phút cho vỏ giòn nóng, rạch dọc thân bánh rồi phết một lớp pate mỏng.","Kẹp trứng ốp la, hành ngò vào bánh mì, rắc chút tiêu xay hoặc xì dầu là dùng ngay."]'),
    ('V05','FOOD','Bún bò Huế cay nồng','VIET','BOTH',45000,45000,65000,40,TRUE,'["Đập dập 2 cây sả và 1 mẩu gừng; nếu hầm xương bò, chần sơ xương qua nước sôi 3–5 phút rồi rửa sạch bọt bẩn để nước dùng thơm trong.","Cho 700ml nước dùng cùng sả đập dập và gừng vào nồi, đun sôi rồi hạ lửa liu riu hầm khoảng 20–25 phút cho nước ngọt và dậy hương sả.","Phi thơm chút dầu ở lửa nhỏ, cho 1 thìa ớt sa tế (và chút mắm ruốc pha loãng lọc cặn nếu thích chuẩn vị Huế) vào đảo đều 1 phút rồi trút vào nồi nước dùng.","Nêm nước dùng với muối, hạt nêm và chút đường cho vị đậm đà cay nồng đặc trưng, giữ sôi lăn tăn trên bếp.","Thịt bò thái lát mỏng, chả lụa cắt miếng vừa ăn; rửa sạch xà lách và rau sống để ráo.","Trụng bún tươi qua nước sôi khoảng 20 giây cho nóng mềm, cho vào tô rồi xếp thịt bò và chả lụa lên mặt.","Chan ngập nước dùng đang sôi bùng để làm chín tái thịt bò, dọn ăn nóng kèm rau sống và chanh ớt."]'),
    ('V06','FOOD','Cơm chiên hải sản','VIET','BOTH',44000,50000,75000,20,FALSE,'["Tôm bóc vỏ rút chỉ lưng, mực làm sạch cắt miếng vừa ăn rồi ướp nhẹ chút tiêu; hành lá thái nhỏ, cơm nguội bóp tơi hạt.","Đun nóng chảo với chút dầu ăn ở lửa lớn, xào nhanh tôm mực khoảng 2 phút đến khi vừa săn chuyển màu thì trút riêng ra đĩa để không bị ra nước.","Dùng lại chảo, cho cơm nguội vào đảo đều ở lửa vừa-lớn 3–4 phút, đập 1 quả trứng gà vào đảo nhanh tay cho trứng bám đều từng hạt cơm khô ráo.","Trút tôm mực đã xào vào đảo chung thêm 1–2 phút, nêm chút muối/hạt nêm vừa miệng, rắc hành lá tiêu xay rồi tắt bếp."]'),
    ('V07','FOOD','Trứng chiên cà chua','VIET','COOK',22000,30000,40000,15,TRUE,'["Cà chua rửa sạch, bỏ cuống rồi thái múi cau hoặc hạt lựu; hành lá rửa sạch cắt nhỏ (tách riêng đầu hành trắng).","Đập 3 quả trứng gà vào tô, thêm 1/3 thìa cà phê muối, chút tiêu và phần lá hành xanh, đánh tan nhẹ cho lòng trắng và lòng đỏ quyện đều.","Phi thơm đầu hành với 1 thìa dầu ăn ở lửa vừa, cho cà chua vào xào 3–4 phút (có thể thêm 1–2 thìa nước) đến khi cà chua mềm tơi ra màu đỏ đẹp.","Dàn đều cà chua trên mặt chảo, đổ trứng vào hạ lửa nhỏ-vừa đậy nắp 2–3 phút cho mặt trứng chín xốp hoặc đảo nhẹ kiểu trứng bác, rắc thêm hành lá và dùng nóng."]'),
    ('V08','FOOD','Canh chua cá lóc','VIET','BOTH',40000,45000,65000,25,FALSE,'["Khử mùi tanh cá lóc phi lê bằng cách xát nhẹ muối và vài giọt nước cốt chanh trong 1 phút rồi rửa sạch lại bằng nước lạnh, để thật ráo và cắt miếng vừa ăn.","Cà chua rửa sạch bổ múi cau; hành lá, ngò rí rửa sạch thái nhỏ; chanh tươi vắt lấy nước cốt và bỏ hạt.","Đun nóng 1 thìa dầu ăn ở lửa vừa, xào sơ nửa phần cà chua khoảng 2 phút để tạo màu đỏ đẹp cho nước canh rồi chế 600ml nước lọc vào đun sôi.","Khi nước sôi già, thả cá lóc vào nồi (nước phải đang sôi để cá không bị tanh), hạ lửa vừa nấu khoảng 4–5 phút đến khi thịt cá chuyển trắng đục và vừa chín tới (không khuấy mạnh tránh nát cá).","Cho phần cà chua còn lại vào nấu thêm 1–2 phút, nêm 1 thìa nước mắm, chút muối và đường cho vị mặn ngọt dịu.","Tắt bếp rồi mới từ từ rót nước cốt chanh vào (tránh đun sôi lâu làm chanh bị đắng), rắc hành ngò và dùng nóng với cơm."]'),
    ('V09','FOOD','Phở gà ta thanh ngọt','VIET','BOTH',36000,40000,55000,30,TRUE,'["Thịt gà ta xát chút muối hạt và gừng để khử mùi rồi rửa sạch; nướng sơ 1 củ gừng và 1 củ hành tím trên bếp 3 phút cho thơm.","Cho gà vào nồi nước lạnh cùng gừng hành nướng và 1/2 thìa muối, đun lửa vừa đến khi sôi thì lập tức hạ lửa thật nhỏ (lăn tăn không sôi bùng) và hớt sạch bọt.","Luộc om gà ở lửa nhỏ khoảng 15–18 phút rồi tắt bếp, đậy vung ngâm thêm 5 phút để thịt chín mềm mọng nước mà da không bị rách.","Vớt gà ra ngâm nhanh vào nước nguội 2 phút cho da săn giòn rồi xé miếng vừa ăn; nêm lại nồi nước dùng gà với muối và hạt nêm cho vị thanh ngọt.","Chần bánh phở tươi qua nước sôi 15–20 giây cho mềm tơi rồi cho vào tô, xếp thịt gà xé và hành lá thái nhỏ lên trên.","Đun nước dùng sôi bùng trở lại, chan ngập tô phở và rắc thêm ngò rí, chút tiêu xay để thưởng thức nóng."]'),
    ('V10','FOOD','Bún đậu mắm tôm','VIET','BOTH',35000,40000,60000,20,FALSE,'["Đậu hũ non cắt miếng vuông vừa ăn, thấm khô bề mặt; thịt ba chỉ rửa sạch luộc sôi trong nước có chút muối khoảng 12–15 phút cho chín mềm rồi vớt ra ngâm nước nguội để thái lát mỏng.","Đun nóng dầu trong chảo ngập mặt đáy ở lửa vừa, thả đậu hũ vào chiên vàng giòn các mặt khoảng 6–8 phút rồi vớt ra giấy thấm dầu.","Pha 2 thìa mắm tôm với nước cốt chanh, chút đường và vài giọt dầu nóng vừa chiên đậu, đánh mạnh tay đến khi mắm tôm sủi bọt trắng bông mịn, thêm ớt thái lát nếu ăn cay.","Xếp bún tươi cắt miếng, đậu hũ giòn, thịt luộc và rau sống rửa ráo ra mẹt hoặc đĩa lớn, dùng kèm chén mắm tôm đã pha."]'),
    ('V11','FOOD','Gỏi cuốn tôm thịt','VIET','BOTH',32000,35000,50000,20,FALSE,'["Thịt ba chỉ luộc chín khoảng 12–15 phút rồi thái lát mỏng; tôm luộc 2–3 phút đến khi đỏ hồng thì bóc vỏ, bỏ chỉ lưng và chẻ đôi theo chiều dọc.","Rửa thật sạch xà lách và rau sống, để ráo nước hoàn toàn để bánh tráng không bị rách khi cuốn; giã dập nhẹ đậu phộng rang.","Làm ẩm nhẹ từng tờ bánh tráng (hoặc nhúng nhanh qua nước ấm), trải phẳng lên thớt, xếp xà lách, rau sống, thịt luộc ở phần dưới rồi gập hai mép, cuộn nửa vòng, đặt tôm nằm ngửa lên và cuộn chặt tay tới hết.","Pha nước chấm đậu phộng (hoặc nước tương pha chút đường, tỏi ớt) rắc đậu phộng rang lên trên và dùng kèm gỏi cuốn."]'),
    ('V12','FOOD','Cháo sườn nóng hổi','VIET','BOTH',28000,25000,40000,35,FALSE,'["Sườn non rửa sạch, chặt miếng vừa ăn, chần qua nước sôi 3 phút rồi rửa lại với nước sạch để loại bỏ tạp chất và mùi hôi.","Vo sơ gạo, ngâm nước khoảng 15 phút rồi để ráo, sau đó giã dập nhẹ hoặc xay vỡ hạt để cháo nhanh sánh mịn.","Cho sườn non vào nồi cùng 700ml nước, đun sôi rồi hạ lửa nhỏ ninh khoảng 15–20 phút (thường xuyên hớt bọt) cho sườn tiết nước ngọt và mềm thịt.","Trút gạo vỡ vào nồi nước ninh sườn, khuấy đều tay để gạo không dính đáy nồi, tiếp tục nấu ở lửa nhỏ trong 12–15 phút đến khi cháo nở nhuyễn sánh mượt.","Nêm nhẹ muối và hạt nêm cho vị thanh ngọt tự nhiên của sườn.","Múc cháo sườn nóng hổi ra tô, rắc hành lá ngò rí thái nhỏ cùng nhiều tiêu xay (có thể thêm quẩy giòn) và dùng ngay."]'),
    ('V13','FOOD','Thịt kho trứng cút kiểu nhà','VIET','COOK',34000,40000,55000,35,FALSE,'["Thịt ba chỉ rửa sạch, cắt miếng vuông vừa ăn (khoảng 3–4cm), chần sơ nước sôi 2 phút rồi rửa sạch cho hết bọt; trứng luộc chín bóc vỏ (có thể chiên sơ nhẹ hoặc giữ nguyên).","Thắng nước màu trên chảo/nồi ở lửa nhỏ với 10g đường và 2 thìa nước đến khi chuyển màu cánh gián đẹp thì tắt bếp (tránh cháy khét) rồi cho 2 thìa nước lọc vào.","Cho thịt ba chỉ vào áp chảo/xào săn cạnh ở lửa vừa khoảng 3–4 phút, nêm 2 thìa nước mắm vào đảo đều cho thịt ngấm mắm thơm.","Đổ nước dừa tươi (hoặc nước lọc) xâm xấp mặt thịt, đun sôi rồi hớt bọt và hạ lửa thật nhỏ liu riu.","Cho trứng đã bóc vỏ vào kho chung cùng thịt ở lửa nhỏ trong khoảng 20–25 phút đến khi thịt mềm rục, mỡ trong và nước kho hơi sánh lại.","Nêm lại vị mặn ngọt hài hòa, múc ra đĩa sâu lòng rắc thêm chút tiêu xay và ăn nóng cùng cơm trắng."]'),
    ('V14','FOOD','Bún thịt nướng kiểu nhà','VIET','BOTH',38000,40000,55000,25,FALSE,'["Thịt ba chỉ rửa sạch, thấm khô và thái lát mỏng vừa ăn (khoảng 0.5cm); ướp thịt với hành tỏi băm, nước mắm, chút đường, tiêu và 1 thìa dầu ăn trong tối thiểu 15 phút cho thấm gia vị.","Trong lúc chờ ướp thịt, rửa sạch xà lách và rau sống để ráo; giã dập đậu phộng rang và pha sẵn chén nước mắm chua ngọt tỏi ớt.","Làm nóng chảo gang hoặc chảo chống dính ở lửa vừa, xếp từng lát thịt vào áp chảo/nướng mỗi mặt 2–3 phút đến khi thịt chín vàng xém cạnh và thơm lừng.","Cho bún tươi và rau sống cắt nhỏ vào tô, xếp thịt nướng nóng hổi lên trên.","Rắc đậu phộng rang, hành phi (nếu có) và chan nước mắm chua ngọt lên tô bún rồi trộn đều thưởng thức."]'),

    -- ================= 8 MÓN Á (FOOD) =================
    ('A01','FOOD','Kimbap cuộn trứng thanh đạm','ASIA','BOTH',30000,35000,55000,20,TRUE,'["Cà rốt gọt vỏ thái sợi dài, xào hoặc chần sơ 2 phút với chút muối cho chín giòn; đánh tan 2 quả trứng với xíu muối rồi tráng thành miếng dày và cắt dải dài bằng ngón tay.","Trộn cơm nóng với 1/2 thìa dầu mè, chút muối và hạt mè đen cho thơm dẻo rồi để nguội bớt.","Đặt lá rong biển mặt nhám hướng lên trên (có thể dùng mành tre), dàn đều lớp cơm mỏng phủ 2/3 lá, xếp trứng chiên và cà rốt vào giữa rồi cuộn tròn thật chắc tay.","Thoa một lớp mỏng dầu mè lên vỏ cuộn kimbap cho bóng thơm, dùng dao bén lau ướt lưỡi cắt thành từng khoanh dày khoảng 1.5–2cm."]'),
    ('A02','FOOD','Mì Ramen thịt xá xíu','ASIA','BOTH',48000,65000,110000,30,TRUE,'["Nấu trứng lòng đào: đun sôi nước, nhẹ nhàng thả trứng vào luộc đúng 6 phút 30 giây ở lửa vừa rồi vớt ngay vào tô nước đá lạnh 5 phút mới bóc vỏ, cắt đôi.","Thịt ba chỉ cuộn tròn buộc chỉ (hoặc để nguyên miếng dày), áp chảo vàng đều các mặt ở lửa vừa 4–5 phút cho xém cạnh thơm.","Hạ lửa nhỏ, cho 2 thìa nước tương, chút đường và 100ml nước vào rim thịt khoảng 10–12 phút (lật đều) đến khi thấm đậm vị xá xíu rồi vớt ra thái lát.","Nấm mỡ/nấm đùi gà lau sạch thái lát, áp chảo nhanh 2 phút với chút nước sốt thịt.","Pha 400ml nước dùng từ phần sốt rim thịt vừa nấu (hoặc nước hầm xương), thêm chút nước tương cho vừa miệng rồi đun sôi lăn tăn.","Đun sôi một nồi nước khác, thả mì Ramen tươi vào luộc đúng 2–3 phút cho sợi dai vừa rồi vớt ra ráo nước cho vào tô.","Chan nước dùng nóng ngập mì, xếp thịt xá xíu, trứng lòng đào và nấm áp chảo lên trên rồi dùng ngay."]'),
    ('A03','FOOD','Cơm cà ri Nhật Bản','ASIA','BOTH',42000,55000,85000,30,TRUE,'["Khoai tây và cà rốt gọt vỏ, rửa sạch rồi cắt khối vuông vừa ăn (khoảng 2cm); ức gà phi lê thấm khô, cắt miếng vuông tương đương.","Làm nóng 1 thìa dầu ăn trong nồi ở lửa vừa, xào ức gà khoảng 3 phút cho săn mặt ngoài.","Cho khoai tây và cà rốt vào đảo chung 2 phút, sau đó đổ khoảng 400ml nước lọc xâm xấp mặt nguyên liệu, đun sôi và hớt bọt.","Hạ lửa nhỏ, đậy nắp hầm khoảng 12–15 phút đến khi khoai tây và cà rốt chín mềm (dùng đũa xiên nhẹ qua được).","Tắt bếp tạm thời, bẻ nhỏ viên sốt cà ri Nhật thả vào nồi khuấy tan hoàn toàn để không bị vón cục, sau đó bật lại lửa nhỏ đun thêm 4–5 phút (khuấy đều đáy) đến khi sốt sánh mịn.","Xới cơm trắng nóng ra đĩa sâu lòng, chan sốt cà ri gà rau củ lên một nửa đĩa cơm và thưởng thức nóng."]'),
    ('A04','FOOD','Pad Thai tôm đậu phộng','ASIA','BOTH',46000,55000,85000,20,FALSE,'["Ngâm bánh phở khô Pad Thai trong nước ấm khoảng 10–15 phút đến khi sợi phở mềm dẻo (không nhũn) rồi vớt ra để ráo.","Tôm bóc vỏ rút chỉ lưng; pha sẵn hỗn hợp sốt gồm nước mắm, đường, chút nước cốt me/chanh tươi và ớt bột nếu thích cay; giã dập đậu phộng rang.","Làm nóng chảo với chút dầu ở lửa lớn, xào nhanh tôm khoảng 2 phút đến khi săn lại rồi gạt sang một bên chảo, đập trứng gà vào đảo tơi vừa chín.","Cho bánh phở đã ráo nước và phần sốt đã pha vào chảo, đảo đều tay 2–3 phút ở lửa vừa-lớn đến khi sợi phở thấm sốt và dẻo bóng.","Tắt bếp, gắp Pad Thai ra đĩa, rắc đậu phộng rang giã dập và đặt kèm miếng chanh tươi để vắt khi ăn."]'),
    ('A05','FOOD','Mì cay hải sản Hàn Quốc','ASIA','BOTH',50000,55000,79000,20,FALSE,'["Tôm rút chỉ lưng, mực làm sạch khứa vảy rồng cắt miếng vừa ăn; kimchi cải thảo cắt khúc vừa miệng.","Phi nhẹ chút dầu ăn ở lửa vừa, cho kimchi và 1 thìa ớt sa tế vào xào thơm trong 1–2 phút rồi đổ khoảng 450ml nước lọc vào đun sôi.","Khi nước dùng sôi bùng, thả mì Ramen tươi vào nấu khoảng 2 phút rồi cho tôm và mực vào nấu thêm 2 phút đến khi hải sản chín tới không bị dai.","Nêm lại độ mặn cay cho vừa khẩu vị (tận dụng nước kimchi tạo vị chua thanh), múc ra tô nóng và thưởng thức ngay."]'),
    ('A06','FOOD','Đậu hũ sốt Tứ Xuyên','ASIA','COOK',32000,45000,65000,20,FALSE,'["Đậu hũ non nhẹ nhàng cắt khối vuông 2cm, chần nhanh qua nước sôi có pha xíu muối trong 1 phút rồi vớt ra để đậu săn và không bị nát khi đảo.","Làm nóng chảo với chút dầu ở lửa vừa, xào tơi 80g thịt bò bằm cùng 1 thìa ớt sa tế trong 2–3 phút cho dậy mùi thơm và ra màu đỏ đẹp.","Thêm 2 thìa nước tương và khoảng 100ml nước lọc vào đun sôi nhẹ, thả đậu hũ non vào lắc nhẹ chảo (tránh đảo mạnh), om ở lửa nhỏ 3–4 phút cho ngấm vị.","Hòa 1 thìa nhỏ bột bắp/bột năng với 2 thìa nước lạnh rồi rưới từ từ vào chảo đến khi sốt sánh bóng thì tắt bếp, dùng nóng với cơm trắng."]'),
    ('A07','FOOD','Cơm trộn Bibimbap Hàn Quốc','ASIA','BOTH',40000,55000,85000,25,FALSE,'["Rửa sạch xà lách và rau sống, cắt khúc vừa ăn (có thể chần sơ phần rau cải nếu thích ăn mềm); kimchi cải thảo cắt miếng nhỏ.","Xào nhanh 80g thịt bò bằm ở lửa vừa-lớn với chút nước tương, tỏi và tiêu trong 3 phút đến khi thịt săn thơm.","Chiên 1 quả trứng gà ốp la ở lửa nhỏ để giữ lòng đỏ chảy béo ngậy.","Múc cơm trắng nóng ra tô sâu lòng, xếp lần lượt thịt bò bằm, kimchi và rau củ xung quanh, đặt trứng ốp la lên chính giữa.","Thêm 1 thìa tương ớt Hàn Quốc (hoặc sa tế dịu cay) cùng chút dầu mè, trộn đều trước khi thưởng thức."]'),
    ('A08','FOOD','Cơm gà sốt Teriyaki','ASIA','BOTH',36000,45000,70000,20,TRUE,'["Ức gà rửa sạch thấm khô, khứa nhẹ vài đường trên mặt thịt để nhanh chín và thấm sốt; ướp chút muối tiêu trong 5 phút.","Áp chảo ức gà với 1 thìa dầu ăn ở lửa vừa mỗi mặt khoảng 4–5 phút đến khi hai mặt vàng xém và chín đều.","Hạ lửa nhỏ, pha 2 thìa nước tương với 1 thìa mật ong (hoặc đường) và 2 thìa nước lọc rưới vào chảo, rim lật đều 2–3 phút đến khi sốt kẹo lại áo bóng quanh miếng gà.","Để gà nghỉ 2 phút rồi thái lát xéo, xếp lên bát cơm nóng cùng rau xà lách tươi và rưới phần sốt Teriyaki còn lại lên trên."]'),

    -- ================= 6 MÓN ÂU (FOOD) =================
    ('E01','FOOD','Mì Ý sốt bò bằm Bolognese','EUROPE','BOTH',46000,60000,95000,25,TRUE,'["Đun sôi nồi nước với 1 thìa muối, thả 120g mì Spaghetti vào luộc khoảng 8–10 phút theo hướng dẫn gói cho sợi chín vừa dai (al dente) rồi vớt ra (giữ lại 50ml nước luộc mì).","Cà chua khứa chữ thập trụng nước sôi 30 giây để bóc vỏ, bỏ hạt rồi băm nhuyễn.","Làm nóng 1 thìa dầu ô liu ở lửa vừa, xào săn 120g thịt bò bằm trong 3 phút rồi cho cà chua băm vào đảo đều.","Hạ lửa nhỏ, thêm nước luộc mì vào om sốt khoảng 6–8 phút đến khi cà chua nhuyễn sánh quyện cùng thịt bò, nêm muối tiêu vừa ăn.","Cho mì Spaghetti vào đảo đều với sốt trong 1 phút cho sợi mì áo sốt bóng mượt, gắp ra đĩa và rắc thêm tiêu đen."]'),
    ('E02','FOOD','Mì Ý sốt kem nấm béo ngậy','EUROPE','BOTH',48000,65000,99000,20,TRUE,'["Luộc 120g mì Spaghetti trong nước sôi pha chút muối khoảng 8–9 phút cho đạt độ chín al dente, vớt ra và giữ lại 50ml nước luộc mì.","Nấm mỡ hoặc nấm đùi gà lau sạch, thái lát vừa ăn; đun nóng 1 thìa dầu ô liu ở lửa vừa-lớn rồi áp chảo nấm khoảng 3–4 phút cho xém cạnh và dậy mùi thơm.","Hạ lửa nhỏ, rót 100ml kem tươi whipping và chút nước luộc mì vào chảo nấm, khuấy nhẹ 2–3 phút đến khi sốt hơi sánh (không đun sôi gắt làm tách béo), nêm muối và tiêu đen.","Trút mì Spaghetti vào đảo đều 1 phút cho sốt kem phủ mượt từng sợi mì rồi bày ra đĩa dùng nóng."]'),
    ('E03','FOOD','Bít tết bò khoai tây áp chảo','EUROPE','BOTH',72000,110000,180000,20,TRUE,'["Lấy thịt bò thăn ra khỏi tủ lạnh trước 15 phút để về nhiệt độ phòng, dùng giấy bếp thấm thật khô hai mặt rồi xát muối và tiêu đen ngay trước khi áp chảo.","Khoai tây (và cà rốt nếu dùng) gọt vỏ cắt thanh vừa ăn, luộc/hấp sơ 5 phút rồi áp chảo với 1 thìa dầu ở lửa vừa 5–6 phút cho vàng giòn các cạnh, vớt ra rắc chút muối.","Đun thật nóng chảo gang hoặc chảo đáy dày trên lửa lớn với 1 thìa dầu ăn đến khi chảo bắt đầu bốc khói nhẹ.","Đặt miếng bò thăn vào áp chảo đúng 2 phút cho mặt dưới xém nâu giòn (không di chuyển thịt), sau đó lật mặt áp tiếp 2 phút nữa để đạt độ chín medium-rare mọng nước.","Nếu thích thơm béo, hạ nhỏ lửa ở 30 giây cuối, thêm bơ/tỏi (nếu có) nghiêng chảo rưới đều lên mặt thịt rồi tắt bếp.","Gắp thịt ra đĩa sạch để nghỉ tối thiểu 5 phút cho nước ngọt thấm ngược vào thớ thịt trước khi cắt lát, dọn ăn kèm khoai tây áp chảo."]'),
    ('E04','FOOD','Salad ức gà dầu giấm lành mạnh','EUROPE','BOTH',32000,45000,75000,15,TRUE,'["Ức gà xát chút muối tiêu rồi áp chảo lửa vừa mỗi mặt 4–5 phút đến khi chín mềm, để nguội bớt 2 phút rồi thái lát vừa ăn.","Rửa sạch xà lách và cà chua, để thật ráo nước, cắt đôi cà chua rồi xếp ra đĩa.","Xếp ức gà lên trên, rưới 1 thìa dầu ô liu (thêm chút nước cốt chanh hoặc giấm nếu thích) và trộn nhẹ trước khi ăn."]'),
    ('E05','FOOD','Pizza hải sản phô mai','EUROPE','BOTH',68000,99000,165000,25,FALSE,'["Làm nóng lò nướng (hoặc nồi chiên không dầu) trước ở 220°C trong 10 phút để nhiệt lò ổn định giúp đế bánh giòn nhanh.","Tôm bóc vỏ rút chỉ lưng, mực làm sạch thái khoanh; chần hoặc xào sơ hải sản trên chảo nóng không dầu trong 1–2 phút rồi thấm khô để tránh làm ướt mặt bánh khi nướng.","Cà chua băm nhuyễn sên nhanh trên chảo 3 phút với chút muối tiêu và dầu ô liu để làm lớp sốt nền sánh đặc.","Phết đều lớp sốt cà chua lên mặt đế bánh Pizza (chừa lại viền bánh khoảng 1.5cm), rải một lớp mỏng phô mai mozzarella bên dưới để bám topping.","Xếp đều tôm và mực đã ráo nước lên mặt bánh, sau đó phủ nốt phần phô mai mozzarella còn lại lên trên.","Đưa vào lò nướng ở 220°C trong khoảng 10–12 phút (hoặc nồi chiên không dầu 200°C khoảng 8–10 phút) đến khi viền bánh vàng giòn và phô mai tan chảy xém nhẹ là hoàn thành."]'),
    ('E06','FOOD','Bánh mì bơ trứng chần Avocado Toast','EUROPE','BOTH',35000,55000,85000,12,FALSE,'["Đun sôi lăn tăn nồi nước nhỏ (khoảng 85–90°C, không sôi bùng), hạ nhỏ lửa rồi nhẹ nhàng thả từng quả trứng vào chần khoảng 3 phút cho lòng trắng đông lại.","Áp chảo hoặc nướng giòn lát bánh mì trong 2 phút; nạo thịt bơ sáp chín dầm nhuyễn cùng chút muối tiêu và vài giọt dầu ô liu.","Phết bơ nghiền lên bánh mì nóng, đặt trứng chần lên trên và rắc thêm tiêu đen để thưởng thức."]'),

    -- ================= 12 ĐỒ UỐNG (DRINK) =================
    ('D01','DRINK','Cà phê sữa đá Sài Gòn','VIET','BOTH',14000,20000,39000,5,TRUE,'["Tráng phin qua nước sôi cho ấm, cho 25g cà phê rang xay vào nén nhẹ nắp gài, rót 20ml nước sôi (92–96°C) ủ nở 30 giây rồi châm thêm 45ml nước sôi để chiết xuất nước cốt.","Cho 2 thìa sữa đặc có đường vào ly thủy tinh, rót nước cốt cà phê nóng vào và khuấy đều cho sữa hòa tan.","Thêm đá viên đầy ly, khuấy nhẹ cho lạnh đều và thưởng thức."]'),
    ('D02','DRINK','Bạc xỉu đá béo thơm','VIET','BOTH',18000,25000,45000,5,TRUE,'["Pha 15g cà phê bằng phin với khoảng 40ml nước sôi lấy nước cốt, rồi lắc hoặc đánh nhẹ trong 20 giây cho lên lớp bọt mịn.","Hòa tan 2 thìa sữa đặc với 120ml sữa tươi không đường trong ly, sau đó cho đá viên vào gần đầy ly.","Rót nhẹ lớp cà phê đã đánh bọt lên trên cùng để tạo tầng đẹp mắt và khuấy nhẹ trước khi uống."]'),
    ('D03','DRINK','Trà đào cam sả thanh mát','VIET','BOTH',22000,30000,55000,10,TRUE,'["Đập dập sả tươi, cho vào ly cùng 1 túi hồng trà và 150ml nước sôi (90–95°C), ủ khoảng 5 phút rồi bỏ bã trà và sả.","Để nước trà nguội bớt, vắt 1/2 quả cam tươi (hoặc thêm chút nước ngâm đào tùy khẩu vị) khuấy đều cho dịu vị.","Cho đá viên vào bình lắc đều với trà, rót ra ly và xếp lát đào ngâm cùng lát cam tươi lên trên."]'),
    ('D04','DRINK','Matcha Latte sữa tươi','ASIA','BOTH',26000,38000,65000,8,TRUE,'["Rây 8g bột Matcha Nhật vào chén, rót khoảng 30ml nước ấm 75°C vào và khuấy ziczac nhanh tay trong 30 giây đến khi bột tan mịn không vón cục.","Hòa 10g đường vào 180ml sữa tươi không đường rồi rót vào ly có sẵn đá viên.","Rót từ từ phần nước Matcha xanh mịn lên bề mặt sữa để tạo hai tầng và khuấy đều khi uống."]'),
    ('D05','DRINK','Trà sữa trân châu đường đen','ASIA','BOTH',24000,32000,59000,15,TRUE,'["Đun sôi 300ml nước, thả trân châu đường đen vào luộc ở lửa vừa khoảng 10–12 phút (hoặc theo hướng dẫn gói) đến khi hạt nở dẻo trong, tắt bếp đậy nắp ủ thêm 3 phút.","Vớt trân châu ra, ngào nhanh trên chảo nhỏ với ít đường đen trong 1–2 phút cho áo lớp siro bóng thơm.","Song song đó, ủ 1 túi trà đen với 100ml nước sôi trong 4 phút để lấy cốt trà đậm rồi để nguội bớt.","Cho trân châu đường đen vào đáy ly, xoay nhẹ để vệt đường đen bám thành ly, thêm đá viên, rót 150ml sữa tươi không đường và cuối cùng là cốt trà đen lên trên."]'),
    ('D06','DRINK','Sữa đậu nành mè đen ấm bụng','VIET','BOTH',15000,15000,30000,15,TRUE,'["Rửa sạch hạt đậu nành đã ngâm mềm (bóc sơ vỏ lụa nếu muốn sữa mịn hơn) và rang thơm nhẹ 15g hạt mè đen trên chảo khô khoảng 2 phút.","Cho đậu nành, mè đen và khoảng 400ml nước lọc vào máy xay sinh tố, xay nhuyễn tốc độ cao trong 60–90 giây.","Lọc hỗn hợp qua rây mịn hoặc túi vải vắt bỏ bã để thu lấy phần nước sữa mượt.","Đổ sữa vào nồi đun lửa nhỏ-vừa và khuấy liên tục đáy nồi khoảng 6–8 phút cho sữa sôi lăn tăn và chín hoàn toàn (tránh khê đáy), thưởng thức ấm hoặc thêm đá."]'),
    ('D07','DRINK','Nước ép cam tươi nguyên chất','OTHER','BOTH',18000,25000,45000,5,TRUE,'["Rửa sạch vỏ 2 quả cam tươi, lăn nhẹ trên mặt bàn cho mềm múi rồi cắt đôi, vắt hoặc ép lấy phần nước cốt nguyên chất (lọc bỏ hạt).","Rót ra ly, giữ nguyên vị ngọt thanh tự nhiên không thêm đường và thưởng thức ngay (có thể thêm vài viên đá mát)."]'),
    ('D08','DRINK','Sinh tố bơ sữa đặc béo mịn','VIET','BOTH',24000,30000,50000,8,FALSE,'["Bổ đôi 1 quả bơ sáp chín, bỏ hạt và nạo sạch phần thịt bơ (tránh cạo sát vỏ để không bị đắng).","Cho thịt bơ, 2 thìa sữa đặc, 80ml sữa tươi không đường và 1 chén đá bào/đá viên nhỏ vào máy xay.","Xay ở tốc độ cao khoảng 45–60 giây đến khi hỗn hợp sánh mịn đồng nhất, rót ra ly và dùng ngay."]'),
    ('D09','DRINK','Sữa hạt hạnh nhân óc chó','EUROPE','BOTH',25000,35000,60000,15,FALSE,'["Ngâm mềm 40g hạnh nhân và óc chó trong nước ấm (hoặc ngâm lạnh qua đêm), rửa sạch lại và bóc bớt lớp vỏ lụa của hạnh nhân để sữa đỡ chát.","Cho các loại hạt cùng 350ml nước lọc vào máy xay, xay nhuyễn mịn ở tốc độ cao trong 60 giây.","Lọc qua rây lưới nhỏ hoặc túi lọc vải để tách bã, giữ lại phần sữa hạt béo mịn.","Đun ấm nhẹ ở lửa nhỏ khoảng 3–4 phút (không cần đun sôi gắt làm mất chất béo tốt), hòa thêm 5g đường hoặc uống nguyên vị thanh béo."]'),
    ('D10','DRINK','Trà tắc mật ong giải nhiệt','VIET','BOTH',14000,15000,30000,5,FALSE,'["Hãm 1 túi trà đen với 150ml nước sôi trong 3–4 phút (không ủ quá lâu để tránh chát), bỏ túi trà và để nguội bớt.","Vắt nước cốt quất (tắc) qua rây bỏ hạt, hòa cùng mật ong và nước trà ấm rồi khuấy đều cho tan.","Thêm đá viên vào ly và thả 1–2 lát tắc cắt mỏng lên trên cho thơm mát."]'),
    ('D11','DRINK','Trà hoa cúc táo đỏ an thần','ASIA','BOTH',16000,25000,45000,8,TRUE,'["Tráng nhanh hoa cúc khô và táo đỏ thái lát qua nước ấm trong 10 giây để làm sạch bụi rồi chắt bỏ nước tráng.","Hãm hoa cúc, táo đỏ với 250ml nước nóng khoảng 90°C trong 5 phút cho tiết hết hương vị dịu nhẹ.","Thêm một ít đường tùy khẩu vị (hoặc giữ nguyên vị ngọt tự nhiên của táo đỏ), dùng nóng hay ướp lạnh đều ngon."]'),
    ('D12','DRINK','Nước ép dưa hấu bạc hà','OTHER','BOTH',16000,22000,40000,5,TRUE,'["Gọt bỏ vỏ xanh và cùi trắng dưa hấu, cắt miếng vuông và tách bỏ hạt rồi cho vào máy ép (hoặc xay nhuyễn lọc qua rây).","Vò nhẹ 3–4 lá bạc hà tươi thả vào đáy ly để tinh dầu tỏa hương thơm mát.","Rót nước ép dưa hấu vào ly, thêm đá viên khuấy nhẹ và thưởng thức ngay cho tươi mát."]');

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


