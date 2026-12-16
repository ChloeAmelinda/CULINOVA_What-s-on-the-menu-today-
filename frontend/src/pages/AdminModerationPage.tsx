import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Flag,
  ImagePlus,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  Unlock,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  adminApi,
  toApiError,
  type AdminDashboardStatsDto,
  type AdminDishDto,
  type AdminIngredientDto,
  type AdminUserDto,
  type HealthTagDto,
  type ReportDto,
} from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../auth/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';
import type { CuisineType, DishMode, ItemType } from '../types/culinova';

type PendingAdminAction =
  | { type: 'DELETE_DISH'; dish: AdminDishDto }
  | { type: 'MODERATE_DISH'; dish: AdminDishDto; nextStatus: 'APPROVED' | 'REJECTED'; reason: string }
  | { type: 'DELETE_INGREDIENT'; ing: AdminIngredientDto }
  | {
      type: 'HANDLE_REPORT';
      rep: ReportDto;
      nextStatus: 'RESOLVED' | 'DISMISSED';
      hideDish: boolean;
      lockAuthor: boolean;
    }
  | { type: 'TOGGLE_USER'; target: AdminUserDto }
  | { type: 'LOGOUT' };

const REASON_LABELS: Record<string, string> = {
  WRONG_PRICE: 'Sai giá tiền',
  WRONG_ALLERGEN: 'Sai cảnh báo dị ứng',
  BAD_IMAGE: 'Ảnh mờ / sai món',
  SPAM: 'Spam / vi phạm',
};

export function AdminModerationPage() {
  const { user, logout, loading: authLoading } = useAuth();
  const { formatVnd } = useCurrency();
  const { colorMode, setColorMode } = useTheme();

  const [tab, setTab] = useState<'DASHBOARD' | 'DISHES' | 'USERS' | 'REPORTS' | 'INGREDIENTS'>('DASHBOARD');

  const [stats, setStats] = useState<AdminDashboardStatsDto | null>(null);
  const [allergiesCatalog, setAllergiesCatalog] = useState<HealthTagDto[]>([]);
  const [conditionsCatalog, setConditionsCatalog] = useState<HealthTagDto[]>([]);

  // Dishes state + pagination & filters
  const [dishStatusFilter, setDishStatusFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('ALL');
  const [dishTypeFilter, setDishTypeFilter] = useState<'ALL' | 'FOOD' | 'DRINK'>('ALL');
  const [dishSearch, setDishSearch] = useState('');
  const [dishPage, setDishPage] = useState(0);
  const [dishes, setDishes] = useState<AdminDishDto[]>([]);
  const [dishTotalPages, setDishTotalPages] = useState(1);
  const [dishTotalElements, setDishTotalElements] = useState(0);

  // Dish Create/Edit drawer
  const [showDishForm, setShowDishForm] = useState(false);
  const [editingDishId, setEditingDishId] = useState<number | null>(null);
  const [dName, setDName] = useState('');
  const [dImageUrl, setDImageUrl] = useState<string>('');
  const [dItemType, setDItemType] = useState<ItemType>('FOOD');
  const [dCuisine, setDCuisine] = useState<CuisineType>('VIET');
  const [dMode, setDMode] = useState<DishMode>('BOTH');
  const [dCookPrice, setDCookPrice] = useState('35000');
  const [dEatMin, setDEatMin] = useState('45000');
  const [dEatMax, setDEatMax] = useState('60000');
  const [dPrep, setDPrep] = useState('25');
  const [dRep, setDRep] = useState(false);
  const [dStatus, setDStatus] = useState<'APPROVED' | 'PENDING' | 'REJECTED'>('APPROVED');
  const [dInstructions, setDInstructions] = useState('Sơ chế nguyên liệu sạch\nChế biến vừa ăn và trình bày');
  const [dIngRows, setDIngRows] = useState<{ ingredientId: number; quantity: number; unit: string; estimatedPriceVnd: number }[]>([]);
  const [dAddIngId, setDAddIngId] = useState('');
  const [uploadingDishImg, setUploadingDishImg] = useState(false);

  // Reports & Ingredients & Users
  const [reportStatusFilter, setReportStatusFilter] = useState<'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL'>('OPEN');
  const [reports, setReports] = useState<ReportDto[]>([]);
  const [ingredients, setIngredients] = useState<AdminIngredientDto[]>([]);
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userActiveFilter, setUserActiveFilter] = useState<'ALL' | 'ACTIVE' | 'LOCKED'>('ALL');

  // Per-dish reject reason & representative flag
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [repFlags, setRepFlags] = useState<Record<number, boolean>>({});
  // Per-report actions
  const [hideDishFlags, setHideDishFlags] = useState<Record<number, boolean>>({});
  const [lockAuthorFlags, setLockAuthorFlags] = useState<Record<number, boolean>>({});

  // Ingredient CRUD form
  const [editingIngId, setEditingIngId] = useState<number | null>(null);
  const [ingName, setIngName] = useState('');
  const [ingCategory, setIngCategory] = useState('Thịt');
  const [ingUnit, setIngUnit] = useState('g');
  const [ingPrice, setIngPrice] = useState('15000');
  const [ingTags, setIngTags] = useState<number[]>([]);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAdminAction | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  const loadStats = useCallback(() => {
    if (!isAdmin) return;
    adminApi.getDashboardStats().then(setStats).catch((e) => setError(toApiError(e).message));
  }, [isAdmin]);

  const loadDishes = useCallback(() => {
    if (!isAdmin) return;
    adminApi
      .listDishes({
        page: dishPage,
        size: 8,
        status: dishStatusFilter,
        itemType: dishTypeFilter,
        search: dishSearch.trim() || undefined,
      })
      .then((res) => {
        setDishes(res.items);
        setDishTotalPages(res.totalPages);
        setDishTotalElements(res.totalElements);
      })
      .catch((e) => setError(toApiError(e).message));
  }, [isAdmin, dishPage, dishStatusFilter, dishTypeFilter, dishSearch]);

  const loadReports = useCallback(() => {
    if (!isAdmin) return;
    adminApi.listReports(reportStatusFilter).then(setReports).catch((e) => setError(toApiError(e).message));
  }, [isAdmin, reportStatusFilter]);

  const loadIngredients = useCallback(() => {
    if (!isAdmin) return;
    adminApi.listIngredients().then(setIngredients).catch((e) => setError(toApiError(e).message));
  }, [isAdmin]);

  const loadUsers = useCallback(() => {
    if (!isAdmin) return;
    adminApi
      .listUsers({
        search: userSearch.trim() || undefined,
        active: userActiveFilter === 'ALL' ? undefined : userActiveFilter === 'ACTIVE',
      })
      .then(setUsers)
      .catch((e) => setError(toApiError(e).message));
  }, [isAdmin, userSearch, userActiveFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    loadStats();
    loadIngredients();
    adminApi
      .listHealthTags()
      .then((t) => {
        setAllergiesCatalog(t.allergies);
        setConditionsCatalog(t.conditions);
      })
      .catch(() => {});
  }, [isAdmin, loadStats, loadIngredients]);

  useEffect(() => {
    loadDishes();
  }, [loadDishes]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  if (authLoading) {
    return (
      <div className="rounded-[28px] border border-sand-border bg-white p-10 text-center text-sm text-sage">
        Đang kiểm tra quyền truy cập…
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-xl rounded-[28px] border border-sand-border bg-white p-8 text-center">
        <span className="inline-block rounded-full bg-badge-teal px-3.5 py-1 text-xs font-extrabold text-white">
          Khu vực Quản trị viên (ROLE_ADMIN)
        </span>
        <h1 className="font-display mt-3 text-3xl font-black text-forest">Cần tài khoản Admin</h1>
        <p className="mt-2 text-sm text-sage">
          Chỉ quản trị viên mới có quyền truy cập trang điều hành, duyệt món, quản lý người dùng và thống kê lượt truy cập.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/login" className="rounded-full bg-forest px-6 py-2.5 text-sm font-extrabold text-white hover:bg-forest-deep">
            Đăng nhập bằng tài khoản Admin
          </Link>
        </div>
      </section>
    );
  }

  const resetDishForm = () => {
    setEditingDishId(null);
    setDName('');
    setDImageUrl('');
    setDItemType('FOOD');
    setDCuisine('VIET');
    setDMode('BOTH');
    setDCookPrice('35000');
    setDEatMin('45000');
    setDEatMax('60000');
    setDPrep('25');
    setDRep(false);
    setDStatus('APPROVED');
    setDInstructions('Sơ chế nguyên liệu sạch\nChế biến vừa ăn và trình bày');
    setDIngRows([]);
    setDAddIngId('');
  };

  const openEditDish = async (dish: AdminDishDto) => {
    setError('');
    setNotice('');
    try {
      const detail = await adminApi.getDishDetail(dish.id);
      setEditingDishId(dish.id);
      setDName(detail.summary.name);
      setDImageUrl(detail.summary.imageUrl ?? '');
      setDItemType(detail.summary.itemType);
      setDCuisine(detail.summary.cuisineType);
      setDMode(detail.summary.mode);
      setDCookPrice(detail.summary.estimatedCookPriceVnd != null ? String(Math.round(detail.summary.estimatedCookPriceVnd)) : '');
      setDEatMin(detail.summary.eatOutMinPriceVnd != null ? String(Math.round(detail.summary.eatOutMinPriceVnd)) : '');
      setDEatMax(detail.summary.eatOutMaxPriceVnd != null ? String(Math.round(detail.summary.eatOutMaxPriceVnd)) : '');
      setDPrep(detail.summary.prepTimeMins != null ? String(detail.summary.prepTimeMins) : '20');
      setDRep(detail.summary.representative);
      setDStatus(detail.summary.status);
      setDInstructions((detail.instructions || []).join('\n'));
      setDIngRows(
        detail.ingredients.map((i) => ({
          ingredientId: i.ingredientId,
          quantity: Number(i.quantity) || 1,
          unit: i.unit,
          estimatedPriceVnd: Math.round(i.estimatedPriceVnd),
        })),
      );
      setShowDishForm(true);
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  const handleSaveDish = async () => {
    setError('');
    setNotice('');
    if (!dName.trim()) {
      setError('Vui lòng nhập tên món.');
      return;
    }
    const payload = {
      name: dName.trim(),
      imageUrl: dImageUrl.trim() || null,
      itemType: dItemType,
      cuisineType: dCuisine,
      mode: dMode,
      estimatedCookPriceVnd: dCookPrice.trim() ? Number(dCookPrice) : null,
      eatOutMinPriceVnd: dEatMin.trim() ? Number(dEatMin) : null,
      eatOutMaxPriceVnd: dEatMax.trim() ? Number(dEatMax) : null,
      prepTimeMins: dPrep.trim() ? Number(dPrep) : 20,
      isRepresentative: dRep,
      status: dStatus,
      instructions: dInstructions.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
      ingredients: dIngRows,
    };

    try {
      if (editingDishId) {
        await adminApi.updateDish(editingDishId, payload);
        setNotice(`Đã cập nhật món "${payload.name}".`);
      } else {
        await adminApi.createDish(payload);
        setNotice(`Đã tạo mới món "${payload.name}".`);
      }
      setShowDishForm(false);
      resetDishForm();
      loadDishes();
      loadStats();
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  const executeDeleteDish = async (dish: AdminDishDto) => {
    setError('');
    setNotice('');
    setBusyId(dish.id);
    try {
      await adminApi.deleteDish(dish.id);
      setNotice(`Đã xóa món "${dish.name}".`);
      loadDishes();
      loadStats();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteDish = (dish: AdminDishDto) => {
    setPendingAction({ type: 'DELETE_DISH', dish });
  };

  const executeModerate = async (dish: AdminDishDto, nextStatus: 'APPROVED' | 'REJECTED', reason: string) => {
    setError('');
    setNotice('');
    setBusyId(dish.id);
    try {
      await adminApi.moderateDish(dish.id, {
        status: nextStatus,
        rejectReason: nextStatus === 'REJECTED' ? reason : undefined,
        isRepresentative: repFlags[dish.id] ?? dish.representative,
      });
      setNotice(
        nextStatus === 'APPROVED'
          ? `Đã duyệt công khai bài "${dish.name}"!`
          : `Đã từ chối bài "${dish.name}" kèm lý do cho tác giả.`,
      );
      loadDishes();
      loadStats();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleModerate = (dish: AdminDishDto, nextStatus: 'APPROVED' | 'REJECTED') => {
    setError('');
    setNotice('');
    const reason = (reasons[dish.id] ?? '').trim();
    if (nextStatus === 'REJECTED' && reason.length < 10) {
      setError('BR-07: Khi từ chối bài đăng, bắt buộc nhập lý do tối thiểu 10 ký tự.');
      return;
    }
    setPendingAction({ type: 'MODERATE_DISH', dish, nextStatus, reason });
  };

  const executeReportAction = async (
    rep: ReportDto,
    nextStatus: 'RESOLVED' | 'DISMISSED',
    hideDish: boolean,
    lockAuthor: boolean,
  ) => {
    setError('');
    setNotice('');
    setBusyId(rep.id);
    try {
      await adminApi.handleReport(rep.id, { status: nextStatus, hideDish, lockAuthor });
      setNotice(
        `Đã xử lý báo cáo #${rep.id} (${nextStatus})${hideDish ? ' • Đã ẩn bài vi phạm' : ''}${lockAuthor ? ' • Đã khóa tài khoản tác giả' : ''}.`,
      );
      loadReports();
      loadDishes();
      loadUsers();
      loadStats();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleReportAction = (rep: ReportDto, nextStatus: 'RESOLVED' | 'DISMISSED') => {
    const hideDish = nextStatus === 'RESOLVED' && Boolean(hideDishFlags[rep.id]);
    const lockAuthor = nextStatus === 'RESOLVED' && Boolean(lockAuthorFlags[rep.id]);
    if (hideDish || lockAuthor) {
      setPendingAction({ type: 'HANDLE_REPORT', rep, nextStatus, hideDish, lockAuthor });
      return;
    }
    void executeReportAction(rep, nextStatus, false, false);
  };

  const executeToggleUserStatus = async (u: AdminUserDto) => {
    setError('');
    setNotice('');
    setBusyId(u.id);
    try {
      const updated = await adminApi.updateUserStatus(u.id, !u.active);
      setNotice(
        updated.active
          ? `Đã mở khóa tài khoản "${updated.fullName}".`
          : `Đã khóa tài khoản "${updated.fullName}".`,
      );
      loadUsers();
      loadStats();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleUserStatus = (u: AdminUserDto) => {
    setPendingAction({ type: 'TOGGLE_USER', target: u });
  };

  const resetIngForm = () => {
    setEditingIngId(null);
    setIngName('');
    setIngCategory('Thịt');
    setIngUnit('g');
    setIngPrice('15000');
    setIngTags([]);
  };

  const handleSaveIngredient = async () => {
    setError('');
    setNotice('');
    if (!ingName.trim()) return setError('Vui lòng nhập tên nguyên liệu.');
    try {
      const payload = {
        name: ingName.trim(),
        category: ingCategory.trim() || 'Khác',
        defaultUnit: ingUnit.trim() || 'g',
        referencePriceVnd: Math.max(0, Number(ingPrice) || 0),
        healthTagIds: ingTags,
      };
      if (editingIngId) {
        await adminApi.updateIngredient(editingIngId, payload);
        setNotice(`Đã cập nhật nguyên liệu "${payload.name}".`);
      } else {
        await adminApi.createIngredient(payload);
        setNotice(`Đã thêm nguyên liệu chuẩn "${payload.name}".`);
      }
      resetIngForm();
      loadIngredients();
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  const executeDeleteIngredient = async (ing: AdminIngredientDto) => {
    setError('');
    setNotice('');
    try {
      await adminApi.deleteIngredient(ing.id);
      setNotice(`Đã xóa nguyên liệu "${ing.name}".`);
      loadIngredients();
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  const handleDeleteIngredient = (ing: AdminIngredientDto) => {
    setPendingAction({ type: 'DELETE_INGREDIENT', ing });
  };

  const runPendingAction = async () => {
    if (!pendingAction) return;
    setConfirmBusy(true);
    try {
      switch (pendingAction.type) {
        case 'DELETE_DISH':
          await executeDeleteDish(pendingAction.dish);
          break;
        case 'MODERATE_DISH':
          await executeModerate(pendingAction.dish, pendingAction.nextStatus, pendingAction.reason);
          break;
        case 'DELETE_INGREDIENT':
          await executeDeleteIngredient(pendingAction.ing);
          break;
        case 'HANDLE_REPORT':
          await executeReportAction(
            pendingAction.rep,
            pendingAction.nextStatus,
            pendingAction.hideDish,
            pendingAction.lockAuthor,
          );
          break;
        case 'TOGGLE_USER':
          await executeToggleUserStatus(pendingAction.target);
          break;
        case 'LOGOUT':
          logout();
          break;
      }
    } finally {
      setConfirmBusy(false);
      setPendingAction(null);
    }
  };

  const getDialogProps = (action: PendingAdminAction | null) => {
    if (!action) {
      return {
        open: false,
        title: '',
        description: '',
        confirmLabel: 'Xác nhận',
        variant: 'primary' as const,
      };
    }
    switch (action.type) {
      case 'DELETE_DISH':
        return {
          open: true,
          variant: 'danger' as const,
          title: `Xóa vĩnh viễn món "${action.dish.name}"?`,
          description: 'Hành động này không thể hoàn tác. Món ăn và dữ liệu liên quan sẽ bị xóa khỏi hệ thống.',
          confirmLabel: 'Xóa vĩnh viễn',
        };
      case 'MODERATE_DISH':
        return action.nextStatus === 'APPROVED'
          ? {
              open: true,
              variant: 'primary' as const,
              title: `Duyệt công khai món "${action.dish.name}"?`,
              description: `Món của ${action.dish.authorName} sẽ hiển thị công khai (APPROVED) cho tất cả người dùng${(repFlags[action.dish.id] ?? action.dish.representative) ? ' và được gắn cờ Đại diện Vòng quay.' : '.'}`,
              confirmLabel: 'Duyệt công khai',
            }
          : {
              open: true,
              variant: 'danger' as const,
              title: `Từ chối món "${action.dish.name}"?`,
              description: `Bài viết sẽ chuyển sang REJECTED với lý do: "${action.reason}"`,
              confirmLabel: 'Xác nhận từ chối',
            };
      case 'DELETE_INGREDIENT':
        return {
          open: true,
          variant: 'danger' as const,
          title: `Xóa nguyên liệu "${action.ing.name}"?`,
          description: 'Nguyên liệu này sẽ bị gỡ khỏi danh mục chuẩn. Các món đang tham chiếu có thể bị ảnh hưởng.',
          confirmLabel: 'Xóa nguyên liệu',
        };
      case 'HANDLE_REPORT': {
        const effects: string[] = [];
        if (action.hideDish) effects.push(`ẩn bài "${action.rep.dishName}"`);
        if (action.lockAuthor) effects.push(`khóa tài khoản tác giả "${action.rep.dishAuthorName}"`);
        return {
          open: true,
          variant: 'danger' as const,
          title: `Xác nhận xử lý báo cáo #${action.rep.id}?`,
          description: `Báo cáo sẽ được đánh dấu RESOLVED và hệ thống sẽ thực hiện: ${effects.join(' và ')}.`,
          confirmLabel: 'Xác nhận xử lý',
        };
      }
      case 'TOGGLE_USER':
        return action.target.active
          ? {
              open: true,
              variant: 'danger' as const,
              title: `Khóa tài khoản "${action.target.fullName}"?`,
              description: `Người dùng (${action.target.email}) sẽ bị vô hiệu hóa và không thể đăng nhập hay đóng góp bài mới.`,
              confirmLabel: 'Khóa tài khoản',
            }
          : {
              open: true,
              variant: 'primary' as const,
              title: `Mở khóa tài khoản "${action.target.fullName}"?`,
              description: `Người dùng (${action.target.email}) sẽ được khôi phục quyền truy cập bình thường.`,
              confirmLabel: 'Mở khóa',
            };
      case 'LOGOUT':
        return {
          open: true,
          variant: 'danger' as const,
          title: 'Đăng xuất khỏi trang Quản trị?',
          description: 'Phiên làm việc Quản trị viên hiện tại sẽ kết thúc.',
          confirmLabel: 'Đăng xuất',
        };
    }
  };

  const dialogProps = getDialogProps(pendingAction);

  const toggleIngTag = (id: number) => {
    setIngTags((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const maxViews7 = stats ? Math.max(1, ...stats.dailySeries.map((p) => p.totalViews)) : 1;

  const navItems: {
    id: 'DASHBOARD' | 'DISHES' | 'REPORTS' | 'USERS' | 'INGREDIENTS';
    label: string;
    Icon: typeof BarChart3;
    badge?: number;
    badgeTone?: string;
  }[] = [
    { id: 'DASHBOARD', label: 'Tổng quan & Thống kê', Icon: BarChart3 },
    {
      id: 'DISHES',
      label: 'Kiểm duyệt & Món ăn',
      Icon: Utensils,
      badge: stats?.pendingDishesCount ?? 0,
      badgeTone: 'bg-lime-pop text-[#14433D]',
    },
    {
      id: 'REPORTS',
      label: 'Báo cáo vi phạm',
      Icon: Flag,
      badge: stats?.openReportsCount ?? reports.filter((r) => r.status === 'OPEN').length,
      badgeTone: 'bg-crimson text-white',
    },
    {
      id: 'USERS',
      label: 'Quản lý Người dùng',
      Icon: Users,
      badge: stats?.totalUsers ?? users.length,
      badgeTone: 'bg-white/15 text-white',
    },
    {
      id: 'INGREDIENTS',
      label: 'Nguyên liệu & Dị ứng',
      Icon: Package,
      badge: ingredients.length,
      badgeTone: 'bg-white/15 text-white',
    },
  ];

  const activeNav = navItems.find((n) => n.id === tab) ?? navItems[0];

  return (
    <div
      className="flex min-h-screen flex-col text-forest transition-colors duration-300 lg:flex-row"
      style={{ backgroundColor: 'var(--bg-cream)' }}
    >
      {/* SIDEBAR QUẢN TRỊ RIÊNG BIỆT (KHÔNG CÓ CHỨC NĂNG NGƯỜI DÙNG) */}
      <aside className="flex w-full shrink-0 flex-col justify-between bg-[#14433D] p-5 text-white lg:sticky lg:top-0 lg:h-screen lg:w-72">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-4">
            <div>
              <span className="font-display text-xl font-black tracking-tight text-white">
                CULINOVA <span className="text-lime-pop">ADMIN</span>
              </span>
              <p className="mt-0.5 text-[11px] font-bold text-white/70">
                Kiểm soát &amp; Thống kê Hệ thống
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lime-pop">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </div>

          <nav className="flex flex-wrap gap-1.5 lg:flex-col" aria-label="Menu quản trị viên">
            {navItems.map(({ id, label, Icon, badge, badgeTone }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-xs font-extrabold transition lg:w-full ${
                    active
                      ? 'bg-[#FFFFFF] text-[#14433D] shadow-sm'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {badge != null && badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                        active ? 'bg-[#14433D] text-white' : badgeTone || 'bg-white/20 text-white'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Cụm thông tin Admin + Chế độ Sáng/Tối + Đăng xuất */}
        <div className="mt-6 space-y-3 border-t border-white/15 pt-4">
          <div className="grid grid-cols-3 gap-1 rounded-full bg-black/25 p-1">
            {[
              { id: 'light' as const, label: 'Sáng', Icon: Sun },
              { id: 'dark' as const, label: 'Tối', Icon: Moon },
              { id: 'system' as const, label: 'Auto', Icon: Monitor },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setColorMode(id)}
                className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-extrabold transition ${
                  colorMode === id ? 'bg-lime-pop text-[#14433D]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Icon className="h-3 w-3" /> {label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/10 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-black text-white">{user?.fullName || 'Culinova Admin'}</p>
              <p className="truncate text-[11px] text-white/70">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setPendingAction({ type: 'LOGOUT' })}
              title="Đăng xuất Admin"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-crimson px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-crimson-deep"
            >
              <LogOut className="h-3.5 w-3.5" /> Thoát
            </button>
          </div>
        </div>
      </aside>

      {/* NỘI DUNG CHÍNH QUẢN TRỊ */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-border pb-4">
            <div>
              <p className="text-[11px] font-extrabold tracking-wider text-sage uppercase">
                Culinova Control Panel • RBAC Isolated
              </p>
              <h1 className="font-display text-2xl font-black text-forest sm:text-3xl">
                {activeNav.label}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => {
                loadStats();
                loadDishes();
                loadReports();
                loadUsers();
                loadIngredients();
                setNotice('Đã đồng bộ lại dữ liệu mới nhất từ hệ thống.');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-sand-border bg-white px-4 py-2 text-xs font-extrabold text-forest transition hover:border-forest"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Làm mới dữ liệu
            </button>
          </header>

          {notice && (
            <div className="flex items-center gap-2 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-3 text-sm font-bold text-health-safe">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{notice}</span>
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger">
              {error}
            </div>
          )}

          {/* ==================== TAB 1: DASHBOARD STATS ==================== */}
          {tab === 'DASHBOARD' && stats && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-[24px] border border-sand-border bg-white p-5 shadow-2xs">
                  <p className="text-xs font-extrabold text-sage uppercase">Truy cập hôm nay</p>
                  <p className="font-display mt-1 text-3xl font-black text-forest">{stats.todayViews.toLocaleString('vi-VN')}</p>
                  <p className="mt-1 text-xs font-bold text-badge-teal">
                    {stats.todayUniqueVisitors} khách truy cập duy nhất
                  </p>
                </div>
                <div className="rounded-[24px] border border-sand-border bg-white p-5 shadow-2xs">
                  <p className="text-xs font-extrabold text-sage uppercase">7 ngày gần nhất / Tổng</p>
                  <p className="font-display mt-1 text-3xl font-black text-forest">
                    {stats.last7DaysViews.toLocaleString('vi-VN')}
                  </p>
                  <p className="mt-1 text-xs font-bold text-sage">
                    Tổng cộng: <b className="text-forest">{stats.totalViews.toLocaleString('vi-VN')}</b> lượt xem ({stats.totalUniqueVisitors} khách)
                  </p>
                </div>
                <div className="rounded-[24px] border border-sand-border bg-white p-5 shadow-2xs">
                  <p className="text-xs font-extrabold text-sage uppercase">Tài khoản User</p>
                  <p className="font-display mt-1 text-3xl font-black text-forest">{stats.totalUsers}</p>
                  <p className="mt-1 text-xs font-bold text-sage">
                    Báo cáo đang mở: <b className="text-crimson">{stats.openReportsCount}</b>
                  </p>
                </div>
                <div className="rounded-[24px] border border-sand-border bg-white p-5 shadow-2xs">
                  <p className="text-xs font-extrabold text-sage uppercase">Thực đơn APPROVED</p>
                  <p className="font-display mt-1 text-3xl font-black text-forest">{stats.totalApprovedDishes}</p>
                  <p className="mt-1 text-xs font-bold text-sage">
                    🍽️ {stats.totalApprovedFoods} món • 🧋 {stats.totalApprovedDrinks} đồ uống • ⏳ {stats.pendingDishesCount} chờ duyệt
                  </p>
                </div>
              </div>

              {/* Cảnh báo tác vụ cần xử lý nhanh */}
              {(stats.pendingDishesCount > 0 || stats.openReportsCount > 0) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {stats.pendingDishesCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDishStatusFilter('PENDING');
                        setTab('DISHES');
                      }}
                      className="flex items-center justify-between rounded-2xl border border-health-warn-border bg-health-warn-bg px-5 py-4 text-left transition hover:opacity-95"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-health-warn uppercase">Cần kiểm duyệt ngay</p>
                        <p className="font-display text-lg font-black text-forest">
                          Có {stats.pendingDishesCount} món đóng góp đang chờ duyệt
                        </p>
                      </div>
                      <span className="rounded-full bg-health-warn px-3 py-1 text-xs font-extrabold text-white">Xem →</span>
                    </button>
                  )}
                  {stats.openReportsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setReportStatusFilter('OPEN');
                        setTab('REPORTS');
                      }}
                      className="flex items-center justify-between rounded-2xl border border-health-danger-border bg-health-danger-bg px-5 py-4 text-left transition hover:opacity-95"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-health-danger uppercase">Cảnh báo cộng đồng</p>
                        <p className="font-display text-lg font-black text-forest">
                          Có {stats.openReportsCount} báo cáo vi phạm đang mở
                        </p>
                      </div>
                      <span className="rounded-full bg-crimson px-3 py-1 text-xs font-extrabold text-white">Xử lý →</span>
                    </button>
                  )}
                </div>
              )}

              <div className="rounded-[28px] border border-sand-border bg-white p-6 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-black text-forest">
                    Biểu đồ lưu lượng truy cập 7 ngày qua
                  </h2>
                  <div className="flex items-center gap-4 text-xs font-bold text-sage">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-xs bg-forest" /> Tổng lượt xem
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-xs bg-badge-teal" /> Khách duy nhất
                    </span>
                  </div>
                </div>
                <div className="mt-5 grid h-48 grid-cols-7 items-end gap-3">
                  {stats.dailySeries.map((pt) => {
                    const viewPct = Math.max(6, Math.round((pt.totalViews / maxViews7) * 100));
                    const uniqPct = Math.max(4, Math.round((pt.uniqueVisitors / maxViews7) * 100));
                    return (
                      <div key={pt.visitDate} className="flex h-full flex-col items-center justify-end gap-1.5">
                        <span className="text-[11px] font-black text-forest">
                          {pt.totalViews}/{pt.uniqueVisitors}
                        </span>
                        <div className="flex h-32 w-full max-w-[52px] items-end justify-center gap-1">
                          <div
                            className="w-5 rounded-t-lg bg-forest transition-all"
                            style={{ height: `${viewPct}%` }}
                            title={`${pt.visitDate}: ${pt.totalViews} lượt xem`}
                          />
                          <div
                            className="w-4 rounded-t-lg bg-badge-teal transition-all"
                            style={{ height: `${uniqPct}%` }}
                            title={`${pt.visitDate}: ${pt.uniqueVisitors} khách duy nhất`}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-sage">{pt.visitDate.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

      {/* ==================== TAB 2: QUẢN LÝ MÓN & KIỂM DUYỆT ==================== */}
      {tab === 'DISHES' && (
        <div className="space-y-4 rounded-[28px] border border-sand-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black text-forest">Quản lý &amp; Kiểm duyệt Món ăn ({dishTotalElements})</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                resetDishForm();
                setShowDishForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-lime-pop px-5 py-2.5 text-xs font-extrabold text-[#14433D] hover:bg-lime-deep"
            >
              <Plus className="h-4 w-4" /> Thêm món mới
            </button>
          </div>

          {showDishForm && (
            <div className="space-y-4 rounded-2xl border-2 border-forest/30 bg-cream p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-black text-forest">
                  {editingDishId ? `Chỉnh sửa món #${editingDishId}` : 'Admin tạo món mới'}
                </h3>
                <button type="button" onClick={() => setShowDishForm(false)} className="text-xs font-extrabold text-sage">
                  Đóng ✕
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  value={dName}
                  onChange={(e) => setDName(e.target.value)}
                  placeholder="Tên món ăn / đồ uống *"
                  className="sm:col-span-2 rounded-full border border-sand-border bg-white px-4 py-2 text-sm font-bold text-forest"
                />
                <select
                  value={dItemType}
                  onChange={(e) => setDItemType(e.target.value as ItemType)}
                  className="rounded-full border border-sand-border bg-white px-3 py-2 text-xs font-bold text-forest"
                >
                  <option value="FOOD">Món ăn (FOOD)</option>
                  <option value="DRINK">Đồ uống (DRINK)</option>
                </select>
                <select
                  value={dCuisine}
                  onChange={(e) => setDCuisine(e.target.value as CuisineType)}
                  className="rounded-full border border-sand-border bg-white px-3 py-2 text-xs font-bold text-forest"
                >
                  <option value="VIET">Việt</option>
                  <option value="ASIA">Á</option>
                  <option value="EUROPE">Âu</option>
                  <option value="OTHER">Khác</option>
                </select>
                <select
                  value={dMode}
                  onChange={(e) => setDMode(e.target.value as DishMode)}
                  className="rounded-full border border-sand-border bg-white px-3 py-2 text-xs font-bold text-forest"
                >
                  <option value="BOTH">Cả 2 (BOTH)</option>
                  <option value="COOK">Tự làm (COOK)</option>
                  <option value="EAT_OUT">Ra quán (EAT_OUT)</option>
                </select>
                <input
                  type="number"
                  value={dCookPrice}
                  onChange={(e) => setDCookPrice(e.target.value)}
                  placeholder="Giá tự nấu (đ)"
                  className="rounded-full border border-sand-border bg-white px-3 py-2 text-xs font-bold text-forest"
                />
                <input
                  type="number"
                  value={dEatMin}
                  onChange={(e) => setDEatMin(e.target.value)}
                  placeholder="Ăn ngoài Min (đ)"
                  className="rounded-full border border-sand-border bg-white px-3 py-2 text-xs font-bold text-forest"
                />
                <input
                  type="number"
                  value={dEatMax}
                  onChange={(e) => setDEatMax(e.target.value)}
                  placeholder="Ăn ngoài Max (đ)"
                  className="rounded-full border border-sand-border bg-white px-3 py-2 text-xs font-bold text-forest"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={dImageUrl}
                  onChange={(e) => setDImageUrl(e.target.value)}
                  placeholder="URL ảnh (hoặc upload bên cạnh)"
                  className="min-w-[220px] flex-1 rounded-full border border-sand-border bg-white px-4 py-2 text-xs font-semibold text-forest"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-forest bg-white px-4 py-2 text-xs font-extrabold text-forest">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {uploadingDishImg ? 'Đang tải…' : 'Upload ảnh'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.currentTarget.value = '';
                      if (!f) return;
                      setUploadingDishImg(true);
                      try {
                        const up = await adminApi.uploadDishImage(f);
                        setDImageUrl(up.imageUrl);
                      } catch (err) {
                        setError(toApiError(err).message);
                      } finally {
                        setUploadingDishImg(false);
                      }
                    }}
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-forest">
                  <input type="checkbox" checked={dRep} onChange={(e) => setDRep(e.target.checked)} className="accent-forest" />
                  Đưa vào Vòng quay đại diện
                </label>
              </div>

              {/* Nguyên liệu của món */}
              <div className="space-y-2 rounded-xl border border-sand-border bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={dAddIngId}
                    onChange={(e) => setDAddIngId(e.target.value)}
                    className="min-w-[200px] flex-1 rounded-full border border-sand-border bg-cream px-3 py-1.5 text-xs font-bold text-forest"
                  >
                    <option value="">— Chọn thêm nguyên liệu vào món —</option>
                    {ingredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} (~{Math.round(ing.referencePriceVnd)}đ/{ing.defaultUnit})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const ing = ingredients.find((x) => String(x.id) === dAddIngId);
                      if (!ing || dIngRows.some((r) => r.ingredientId === ing.id)) return;
                      setDIngRows((p) => [
                        ...p,
                        { ingredientId: ing.id, quantity: 1, unit: ing.defaultUnit, estimatedPriceVnd: Math.round(ing.referencePriceVnd) },
                      ]);
                      setDAddIngId('');
                    }}
                    className="rounded-full bg-forest px-4 py-1.5 text-xs font-extrabold text-white"
                  >
                    + Thêm
                  </button>
                </div>
                {dIngRows.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {dIngRows.map((row) => {
                      const meta = ingredients.find((i) => i.id === row.ingredientId);
                      return (
                        <span key={row.ingredientId} className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1 text-xs font-bold text-forest border border-sand-border">
                          {meta?.name ?? `#${row.ingredientId}`} ({row.quantity} {row.unit})
                          <button type="button" onClick={() => setDIngRows((p) => p.filter((x) => x.ingredientId !== row.ingredientId))} className="text-crimson">
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <textarea
                rows={3}
                value={dInstructions}
                onChange={(e) => setDInstructions(e.target.value)}
                placeholder="Các bước chế biến (mỗi dòng 1 bước)…"
                className="w-full rounded-2xl border border-sand-border bg-white p-3 text-xs font-semibold text-forest"
              />

              <div className="flex justify-end gap-2">
                <button type="button" onClick={handleSaveDish} className="rounded-full bg-forest px-6 py-2 text-xs font-extrabold text-white">
                  {editingDishId ? 'Lưu cập nhật món' : 'Tạo món (APPROVED)'}
                </button>
              </div>
            </div>
          )}

          {/* Bộ lọc */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-sage" />
              <input
                type="text"
                value={dishSearch}
                onChange={(e) => {
                  setDishSearch(e.target.value);
                  setDishPage(0);
                }}
                placeholder="Tìm tên món hoặc tác giả…"
                className="w-full rounded-full border border-sand-border bg-cream py-2 pr-4 pl-9 text-xs font-semibold text-forest"
              />
            </div>
            {(['ALL', 'FOOD', 'DRINK'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setDishTypeFilter(t);
                  setDishPage(0);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${
                  dishTypeFilter === t ? 'bg-badge-teal text-white' : 'border border-sand-border bg-cream text-forest'
                }`}
              >
                {t}
              </button>
            ))}
            {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setDishStatusFilter(st);
                  setDishPage(0);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${
                  dishStatusFilter === st ? 'bg-forest text-white' : 'border border-sand-border bg-cream text-forest'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {dishes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand-border bg-cream p-8 text-center text-sm text-sage">
              Không có món nào khớp bộ lọc hiện tại.
            </div>
          ) : (
            <div className="space-y-4">
              {dishes.map((d) => {
                const reasonVal = reasons[d.id] ?? '';
                const canReject = reasonVal.trim().length >= 10;
                return (
                  <div key={d.id} className="rounded-2xl border border-sand-border bg-cream p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        {d.imageUrl && (
                          <img src={d.imageUrl} alt={d.name} className="h-18 w-18 rounded-xl border border-sand-border object-cover" />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-sand-border bg-white px-2.5 py-0.5 text-xs font-extrabold text-forest">
                              {d.itemType === 'DRINK' ? '🧋 Đồ uống' : '🍽️ Món ăn'} • {d.cuisineType}
                            </span>
                            <span className="rounded-full bg-lime-pop px-2.5 py-0.5 text-xs font-extrabold text-[#14433D]">
                              {d.status}
                            </span>
                            {d.representative && (
                              <span className="rounded-full bg-pop-purple px-2.5 py-0.5 text-xs font-extrabold text-forest">
                                Đại diện Vòng quay
                              </span>
                            )}
                          </div>
                          <h3 className="font-display mt-1.5 text-xl font-black text-forest">{d.name}</h3>
                          <p className="text-xs text-sage">
                            Tác giả: <b className="text-forest">{d.authorName}</b> ({d.authorEmail}) • Tự làm:{' '}
                            <b className="text-forest">{formatVnd(d.estimatedCookPriceVnd)}</b>
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                            {d.detectedAllergens.map((a) => (
                              <span key={a} className="rounded-full bg-health-danger-bg px-2.5 py-0.5 font-extrabold text-health-danger">
                                ⛔ Dị ứng: {a}
                              </span>
                            ))}
                            {d.detectedConditions.map((c) => (
                              <span key={c} className="rounded-full bg-health-warn-bg px-2.5 py-0.5 font-extrabold text-health-warn">
                                ⚠️ Bệnh lý: {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-full border border-sand-border bg-white px-3 py-1.5 text-xs font-bold text-forest">
                          <input
                            type="checkbox"
                            checked={repFlags[d.id] ?? d.representative}
                            onChange={(e) => setRepFlags((p) => ({ ...p, [d.id]: e.target.checked }))}
                            className="accent-forest"
                          />
                          Đại diện
                        </label>
                        <button
                          type="button"
                          onClick={() => void openEditDish(d)}
                          className="rounded-full border border-sand-border bg-white p-2 text-forest hover:border-forest"
                          aria-label="Sửa món"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDish(d)}
                          className="rounded-full border border-sand-border bg-white p-2 text-crimson hover:bg-health-danger-bg"
                          aria-label="Xóa món"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-sage">
                        <span>Lý do từ chối (Bắt buộc ≥ 10 ký tự nếu bấm Từ chối — BR-07):</span>
                        <span className={canReject ? 'text-health-safe' : 'text-health-danger'}>
                          {reasonVal.trim().length}/10 ký tự
                        </span>
                      </div>
                      <input
                        type="text"
                        value={reasonVal}
                        onChange={(e) => setReasons((p) => ({ ...p, [d.id]: e.target.value }))}
                        placeholder="VD: Giá nguyên liệu ước tính chưa hợp lý hoặc thiếu bước sơ chế..."
                        className="w-full rounded-full border border-sand-border bg-white px-4 py-2 text-sm text-forest outline-none focus:border-forest"
                      />
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleModerate(d, 'APPROVED')}
                          className="inline-flex items-center gap-1.5 rounded-full bg-health-safe px-5 py-2 text-xs font-extrabold text-white hover:opacity-90 disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" /> DUYỆT (APPROVED)
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id || !canReject}
                          onClick={() => handleModerate(d, 'REJECTED')}
                          className="inline-flex items-center gap-1.5 rounded-full bg-crimson px-5 py-2 text-xs font-extrabold text-white hover:bg-crimson-deep disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <X className="h-4 w-4" /> TỪ CHỐI (REJECTED)
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {dishTotalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={dishPage <= 0}
                onClick={() => setDishPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-sand-border bg-white px-4 py-1.5 text-xs font-extrabold text-forest disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Trước
              </button>
              <span className="text-xs font-bold text-sage">
                Trang <b className="text-forest">{dishPage + 1}</b> / {dishTotalPages}
              </span>
              <button
                type="button"
                disabled={dishPage + 1 >= dishTotalPages}
                onClick={() => setDishPage((p) => Math.min(dishTotalPages - 1, p + 1))}
                className="inline-flex items-center gap-1 rounded-full border border-sand-border bg-white px-4 py-1.5 text-xs font-extrabold text-forest disabled:opacity-40"
              >
                Sau <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: QUẢN LÝ NGƯỜI DÙNG (USER ROLE ONLY) ==================== */}
      {tab === 'USERS' && (
        <div className="space-y-4 rounded-[28px] border border-sand-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-black text-forest">Quản lý Tài khoản Người dùng ({users.length})</h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm tên hoặc email…"
                className="rounded-full border border-sand-border bg-cream px-4 py-1.5 text-xs font-semibold text-forest"
              />
              {(['ALL', 'ACTIVE', 'LOCKED'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setUserActiveFilter(f)}
                  className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${
                    userActiveFilter === f ? 'bg-forest text-white' : 'border border-sand-border bg-cream text-forest'
                  }`}
                >
                  {f === 'ALL' ? 'Tất cả' : f === 'ACTIVE' ? 'Đang hoạt động' : 'Đã khóa'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {users.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-border bg-cream px-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-forest">{u.fullName}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${u.active ? 'bg-health-safe-bg text-health-safe' : 'bg-health-danger-bg text-health-danger'}`}>
                      {u.active ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </div>
                  <p className="text-xs text-sage">
                    {u.email} • {u.authProvider} • Đã đăng {u.dishesCount} món
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === u.id}
                  onClick={() => handleToggleUserStatus(u)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    u.active
                      ? 'border border-crimson bg-white text-crimson hover:bg-health-danger-bg'
                      : 'bg-health-safe text-white hover:opacity-90'
                  }`}
                >
                  {u.active ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  {u.active ? 'Khóa tài khoản' : 'Mở khóa'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: BÁO CÁO VI PHẠM ==================== */}
      {tab === 'REPORTS' && (
        <div className="space-y-4 rounded-[28px] border border-sand-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-black text-forest">Báo cáo vi phạm từ cộng đồng</h2>
            <div className="flex flex-wrap gap-1.5">
              {(['OPEN', 'RESOLVED', 'DISMISSED', 'ALL'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setReportStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                    reportStatusFilter === st ? 'bg-crimson text-white' : 'border border-sand-border bg-cream text-forest'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand-border bg-cream p-8 text-center text-sm text-sage">
              Không có báo cáo nào ở trạng thái {reportStatusFilter}.
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div key={r.id} className="rounded-2xl border border-sand-border bg-cream p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-health-danger-bg px-2.5 py-0.5 text-xs font-extrabold text-health-danger">
                      {REASON_LABELS[r.reason] ?? r.reason}
                    </span>
                    <span className="rounded-full border border-sand-border bg-white px-2.5 py-0.5 text-xs font-extrabold text-forest">
                      {r.status}
                    </span>
                  </div>
                  <h3 className="font-display mt-1 text-xl font-black text-forest">
                    Món bị báo cáo: {r.dishName} ({r.dishStatus})
                  </h3>
                  <p className="text-xs text-sage">
                    Người báo cáo: <b className="text-forest">{r.reporterName}</b> ({r.reporterEmail}) • Tác giả:{' '}
                    <b className="text-forest">{r.dishAuthorName}</b> {r.dishAuthorActive ? '(Hoạt động)' : '(Đã khóa)'}
                  </p>
                  {r.description && (
                    <p className="mt-2 rounded-xl border border-sand-border bg-white p-3 text-sm text-forest">
                      &ldquo;{r.description}&rdquo;
                    </p>
                  )}

                  {r.status === 'OPEN' && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand-border pt-3">
                      <div className="flex flex-wrap gap-4 text-xs font-bold text-forest">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={Boolean(hideDishFlags[r.id])}
                            onChange={(e) => setHideDishFlags((p) => ({ ...p, [r.id]: e.target.checked }))}
                            className="accent-crimson"
                          />
                          Ẩn bài vi phạm
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-health-danger">
                          <input
                            type="checkbox"
                            checked={Boolean(lockAuthorFlags[r.id])}
                            onChange={(e) => setLockAuthorFlags((p) => ({ ...p, [r.id]: e.target.checked }))}
                            className="accent-crimson"
                          />
                          <Lock className="h-3.5 w-3.5" /> Khóa tài khoản tác giả
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleReportAction(r, 'DISMISSED')}
                          className="rounded-full border border-sand-border bg-white px-4 py-2 text-xs font-extrabold text-sage"
                        >
                          Bỏ qua
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleReportAction(r, 'RESOLVED')}
                          className="rounded-full bg-crimson px-5 py-2 text-xs font-extrabold text-white"
                        >
                          Xác nhận xử lý
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: NGUYÊN LIỆU CHUẨN ==================== */}
      {tab === 'INGREDIENTS' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <div className="h-fit space-y-4 rounded-[28px] border border-sand-border bg-white p-6">
            <h2 className="font-display text-xl font-black text-forest">
              {editingIngId ? `Sửa nguyên liệu #${editingIngId}` : 'Thêm nguyên liệu chuẩn mới'}
            </h2>
            <div className="space-y-3">
              <input
                type="text"
                value={ingName}
                onChange={(e) => setIngName(e.target.value)}
                placeholder="Tên nguyên liệu"
                className="w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-semibold text-forest"
              />
              <div className="grid grid-cols-3 gap-2">
                <input type="text" value={ingCategory} onChange={(e) => setIngCategory(e.target.value)} placeholder="Danh mục" className="rounded-full border border-sand-border bg-cream px-3 py-2 text-xs font-bold text-forest" />
                <input type="text" value={ingUnit} onChange={(e) => setIngUnit(e.target.value)} placeholder="Đơn vị" className="rounded-full border border-sand-border bg-cream px-3 py-2 text-xs font-bold text-forest" />
                <input type="number" min={0} value={ingPrice} onChange={(e) => setIngPrice(e.target.value)} placeholder="Giá VNĐ" className="rounded-full border border-sand-border bg-cream px-3 py-2 text-xs font-bold text-forest" />
              </div>

              <div>
                <p className="mb-1.5 text-xs font-extrabold text-health-danger uppercase">Gắn nhãn Dị ứng:</p>
                <div className="flex flex-wrap gap-1.5">
                  {allergiesCatalog.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleIngTag(t.id)}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        ingTags.includes(t.id) ? 'bg-health-danger text-white' : 'border border-sand-border bg-cream text-forest'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-extrabold text-health-warn uppercase">Gắn nhãn Bệnh lý:</p>
                <div className="flex flex-wrap gap-1.5">
                  {conditionsCatalog.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleIngTag(t.id)}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        ingTags.includes(t.id) ? 'bg-health-warn text-white' : 'border border-sand-border bg-cream text-forest'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSaveIngredient}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-forest py-2.5 text-sm font-extrabold text-white hover:bg-forest-deep"
                >
                  <Plus className="h-4 w-4" /> {editingIngId ? 'Lưu cập nhật' : 'Thêm nguyên liệu'}
                </button>
                {editingIngId && (
                  <button type="button" onClick={resetIngForm} className="rounded-full border border-sand-border px-4 py-2.5 text-xs font-bold text-sage">
                    Hủy
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded-[28px] border border-sand-border bg-white p-6">
            <h2 className="font-display text-xl font-black text-forest">Danh mục nguyên liệu chuẩn ({ingredients.length})</h2>
            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {ingredients.map((ing) => (
                <div key={ing.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sand-border bg-cream px-4 py-3">
                  <div>
                    <p className="text-sm font-extrabold text-forest">
                      {ing.name}{' '}
                      <span className="text-xs font-semibold text-sage">
                        ({ing.category} • {formatVnd(ing.referencePriceVnd)}/{ing.defaultUnit})
                      </span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {ing.allergyTags.map((a) => (
                        <span key={a} className="rounded-full bg-health-danger-bg px-2 py-0.5 text-[10px] font-extrabold text-health-danger">
                          ⛔ {a}
                        </span>
                      ))}
                      {ing.conditionTags.map((c) => (
                        <span key={c} className="rounded-full bg-health-warn-bg px-2 py-0.5 text-[10px] font-extrabold text-health-warn">
                          ⚠ {c}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIngId(ing.id);
                        setIngName(ing.name);
                        setIngCategory(ing.category ?? 'Khác');
                        setIngUnit(ing.defaultUnit);
                        setIngPrice(String(Math.round(ing.referencePriceVnd)));
                        setIngTags(ing.healthTagIds);
                      }}
                      className="rounded-full border border-sand-border bg-white p-2 text-forest"
                      aria-label="Sửa nguyên liệu"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteIngredient(ing)}
                      className="rounded-full border border-sand-border bg-white p-2 text-health-danger"
                      aria-label="Xóa nguyên liệu"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
        </div>
      </main>

      <ConfirmDialog
        open={dialogProps.open}
        variant={dialogProps.variant}
        title={dialogProps.title}
        description={dialogProps.description}
        confirmLabel={dialogProps.confirmLabel}
        cancelLabel="Hủy"
        busy={confirmBusy}
        onConfirm={runPendingAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
