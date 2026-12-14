package com.culinova.service;

import com.culinova.entity.HealthTag;
import com.culinova.entity.UserHealthProfile;
import com.culinova.entity.enums.TagType;
import com.culinova.exception.ApiException;
import com.culinova.repository.HealthTagRepository;
import com.culinova.repository.UserHealthProfileRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class HealthProfileService {

    public static final String MEDICAL_DISCLAIMER =
            "Mọi thông tin lọc dị ứng, cảnh báo bệnh lý và định lượng dinh dưỡng trên Culinova chỉ mang tính chất tham khảo, không có giá trị chẩn đoán và không thay thế chỉ định của bác sĩ.";

    public record HealthTagDto(Long id, String name, String type, String warningMessage) {}
    public record HealthTagsCatalogResponse(String medicalDisclaimer, List<HealthTagDto> allergies, List<HealthTagDto> conditions) {}
    public record UserHealthProfileResponse(List<Long> allergyTagIds, List<Long> conditionTagIds, String medicalDisclaimer) {}
    public record UpdateHealthProfileRequest(List<Long> allergyTagIds, List<Long> conditionTagIds) {}

    private final HealthTagRepository tagRepo;
    private final UserHealthProfileRepository profileRepo;

    public HealthProfileService(HealthTagRepository tagRepo, UserHealthProfileRepository profileRepo) {
        this.tagRepo = tagRepo;
        this.profileRepo = profileRepo;
    }

    @Cacheable("healthTags")
    @Transactional(readOnly = true)
    public HealthTagsCatalogResponse getCatalog() {
        List<HealthTag> all = tagRepo.findAllByOrderByTypeAscIdAsc();
        List<HealthTagDto> allergies = new ArrayList<>();
        List<HealthTagDto> conditions = new ArrayList<>();
        for (HealthTag t : all) {
            HealthTagDto dto = new HealthTagDto(t.getId(), t.getName(), t.getType().name(), t.getWarningMessage());
            if (t.getType() == TagType.ALLERGY) {
                allergies.add(dto);
            } else {
                conditions.add(dto);
            }
        }
        return new HealthTagsCatalogResponse(MEDICAL_DISCLAIMER, allergies, conditions);
    }

    @Transactional(readOnly = true)
    public UserHealthProfileResponse getUserProfile(Long userId) {
        Set<Long> saved = new LinkedHashSet<>(profileRepo.findHealthTagIdsByUserId(userId));
        return partitionTagIds(saved);
    }

    @Transactional
    public UserHealthProfileResponse updateUserProfile(Long userId, UpdateHealthProfileRequest req) {
        Set<Long> requested = new LinkedHashSet<>();
        if (req.allergyTagIds() != null) requested.addAll(req.allergyTagIds());
        if (req.conditionTagIds() != null) requested.addAll(req.conditionTagIds());

        if (!requested.isEmpty()) {
            List<HealthTag> found = tagRepo.findAllById(requested);
            if (found.size() != requested.size()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Một hoặc nhiều nhãn sức khỏe không tồn tại.");
            }
        }

        profileRepo.deleteByUserId(userId);
        profileRepo.flush();
        if (!requested.isEmpty()) {
            List<UserHealthProfile> rows = requested.stream()
                    .map(tagId -> new UserHealthProfile(userId, tagId))
                    .toList();
            profileRepo.saveAll(rows);
        }
        return partitionTagIds(requested);
    }

    private UserHealthProfileResponse partitionTagIds(Set<Long> tagIds) {
        if (tagIds.isEmpty()) {
            return new UserHealthProfileResponse(List.of(), List.of(), MEDICAL_DISCLAIMER);
        }
        Map<Long, TagType> types = tagRepo.findAllById(tagIds).stream()
                .collect(Collectors.toMap(HealthTag::getId, HealthTag::getType));
        List<Long> allergies = tagIds.stream().filter(id -> types.get(id) == TagType.ALLERGY).toList();
        List<Long> conditions = tagIds.stream().filter(id -> types.get(id) == TagType.CONDITION).toList();
        return new UserHealthProfileResponse(allergies, conditions, MEDICAL_DISCLAIMER);
    }
}

