import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { healthApi, type HealthTagDto } from '../api/client';
import { useAuth } from '../auth/AuthContext';

const GUEST_STORAGE_KEY = 'culinova.guestHealthProfile';

interface StoredProfile {
  allergyTagIds: number[];
  conditionTagIds: number[];
}

function readGuestProfile(): StoredProfile {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return { allergyTagIds: [], conditionTagIds: [] };
    const parsed = JSON.parse(raw) as Partial<StoredProfile>;
    return {
      allergyTagIds: Array.isArray(parsed.allergyTagIds) ? parsed.allergyTagIds : [],
      conditionTagIds: Array.isArray(parsed.conditionTagIds) ? parsed.conditionTagIds : [],
    };
  } catch {
    return { allergyTagIds: [], conditionTagIds: [] };
  }
}

interface HealthProfileContextValue {
  allergiesCatalog: HealthTagDto[];
  conditionsCatalog: HealthTagDto[];
  medicalDisclaimer: string;
  allergyTagIds: number[];
  conditionTagIds: number[];
  loading: boolean;
  saving: boolean;
  catalogError: string;
  reloadCatalog: () => void;
  saveProfile: (allergyIds: number[], conditionIds: number[]) => Promise<void>;
  activeCount: number;
}

const HealthProfileContext = createContext<HealthProfileContextValue | null>(null);

export function HealthProfileProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [allergiesCatalog, setAllergiesCatalog] = useState<HealthTagDto[]>([]);
  const [conditionsCatalog, setConditionsCatalog] = useState<HealthTagDto[]>([]);
  const [medicalDisclaimer, setMedicalDisclaimer] = useState(
    'Mọi thông tin lọc dị ứng, cảnh báo bệnh lý và định lượng dinh dưỡng trên Culinova chỉ mang tính chất tham khảo, không có giá trị chẩn đoán và không thay thế chỉ định của bác sĩ.',
  );
  const [allergyTagIds, setAllergyTagIds] = useState<number[]>([]);
  const [conditionTagIds, setConditionTagIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [catalogError, setCatalogError] = useState('');

  const reloadCatalog = useCallback(() => {
    setCatalogError('');
    healthApi
      .getCatalog()
      .then((res) => {
        setAllergiesCatalog(res.allergies);
        setConditionsCatalog(res.conditions);
        if (res.medicalDisclaimer) setMedicalDisclaimer(res.medicalDisclaimer);
      })
      .catch(() => {
        setCatalogError(
          'Không tải được danh mục Dị ứng & Bệnh lý từ Backend. Hãy khởi động lại cửa sổ Backend (Ctrl + C rồi chạy lại .\\mvnw.cmd spring-boot:run) và bấm Thử lại.',
        );
      });
  }, []);

  // Tải danh mục 12 nhãn sức khỏe (chỉ cho Guest/User; ADMIN dùng /admin/health-tags)
  useEffect(() => {
    if (authLoading || user?.role === 'ADMIN') return;
    reloadCatalog();
  }, [reloadCatalog, authLoading, user?.role]);

  // Tải hồ sơ sức khỏe theo trạng thái đăng nhập (DB cho USER, localStorage cho Guest, bỏ qua cho ADMIN)
  useEffect(() => {
    if (authLoading) return;
    if (user && user.role === 'USER') {
      setLoading(true);
      healthApi
        .getMyProfile()
        .then((p) => {
          setAllergyTagIds(p.allergyTagIds);
          setConditionTagIds(p.conditionTagIds);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else if (!user) {
      const guest = readGuestProfile();
      setAllergyTagIds(guest.allergyTagIds);
      setConditionTagIds(guest.conditionTagIds);
      setLoading(false);
    } else {
      setAllergyTagIds([]);
      setConditionTagIds([]);
      setLoading(false);
    }
  }, [user, authLoading]);

  const saveProfile = useCallback(
    async (nextAllergies: number[], nextConditions: number[]) => {
      setSaving(true);
      try {
        if (user) {
          const updated = await healthApi.updateMyProfile({
            allergyTagIds: nextAllergies,
            conditionTagIds: nextConditions,
          });
          setAllergyTagIds(updated.allergyTagIds);
          setConditionTagIds(updated.conditionTagIds);
        } else {
          localStorage.setItem(
            GUEST_STORAGE_KEY,
            JSON.stringify({ allergyTagIds: nextAllergies, conditionTagIds: nextConditions }),
          );
          setAllergyTagIds(nextAllergies);
          setConditionTagIds(nextConditions);
        }
      } finally {
        setSaving(false);
      }
    },
    [user],
  );

  return (
    <HealthProfileContext.Provider
      value={{
        allergiesCatalog,
        conditionsCatalog,
        medicalDisclaimer,
        allergyTagIds,
        conditionTagIds,
        loading,
        saving,
        catalogError,
        reloadCatalog,
        saveProfile,
        activeCount: allergyTagIds.length + conditionTagIds.length,
      }}
    >
      {children}
    </HealthProfileContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useHealthProfile() {
  const ctx = useContext(HealthProfileContext);
  if (!ctx) throw new Error('useHealthProfile phải được dùng trong HealthProfileProvider');
  return ctx;
}

