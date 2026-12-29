import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  createAdminDoctorApi,
  getAdminDoctorsApi,
  getAdminSpecialtiesApi,
  patchAdminDoctorApi,
  updateAdminDoctorApi,
} from '../../api/catalog.api';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { Gender } from '../../types/auth';
import { AdminDoctorItem, PaginationMeta, SpecialtyItem } from '../../types/catalog';
import { getInitials } from '../../utils/role';

export function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<AdminDoctorItem[]>([]);
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'true' | 'false'>('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create/Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<AdminDoctorItem | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [specialtyId, setSpecialtyId] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [bio, setBio] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadSpecialties = async () => {
      try {
        const res = await getAdminSpecialtiesApi({ page: 1, limit: 100 });
        setSpecialties(res.items);
      } catch {
        // Non-blocking
      }
    };
    void loadSpecialties();
  }, []);

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminDoctorsApi({
        search: search.trim() || undefined,
        specialtyId: specialtyFilter ? Number(specialtyFilter) : undefined,
        isAvailable: availabilityFilter === 'all' ? undefined : availabilityFilter,
        page,
        limit: 10,
      });
      setDoctors(data.items);
      setPagination(data.pagination);
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error, 'Không thể tải danh sách bác sĩ') });
    } finally {
      setLoading(false);
    }
  }, [search, specialtyFilter, availabilityFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchDoctors();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchDoctors]);

  const openCreateModal = () => {
    setEditingDoctor(null);
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setFullName('');
    setPhone('');
    setGender('');
    setSpecialtyId(specialties[0] ? String(specialties[0].id) : '');
    setExperienceYears('1');
    setBio('');
    setIsAvailable(true);
    setIsActive(true);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (doc: AdminDoctorItem) => {
    setEditingDoctor(doc);
    setEmail(doc.email);
    setPassword('');
    setFullName(doc.full_name);
    setPhone(doc.phone ?? '');
    setGender(doc.gender ?? '');
    setSpecialtyId(String(doc.specialty_id));
    setExperienceYears(String(doc.experience_years));
    setBio(doc.bio ?? '');
    setIsAvailable(doc.is_available);
    setIsActive(doc.is_active);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (!editingDoctor) {
      if (!email.trim()) nextErrors.email = 'Vui lòng nhập email bác sĩ';
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        nextErrors.password = 'Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số';
      }
    }
    if (fullName.trim().length < 2) {
      nextErrors.full_name = 'Họ và tên tối thiểu 2 ký tự';
    }
    if (!specialtyId) {
      nextErrors.specialty_id = 'Vui lòng chọn chuyên khoa';
    }
    const expNum = Number(experienceYears);
    if (!Number.isInteger(expNum) || expNum < 0 || expNum > 70) {
      nextErrors.experience_years = 'Số năm kinh nghiệm phải là số nguyên từ 0 đến 70';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      if (editingDoctor) {
        await updateAdminDoctorApi(editingDoctor.id, {
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          gender: gender || null,
          specialty_id: Number(specialtyId),
          experience_years: expNum,
          bio: bio.trim() || null,
          is_available: isAvailable,
          is_active: isActive,
        });
        setFeedback({ type: 'success', text: `Đã cập nhật thông tin bác sĩ ${fullName.trim()}.` });
      } else {
        await createAdminDoctorApi({
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          gender: gender || null,
          specialty_id: Number(specialtyId),
          experience_years: expNum,
          bio: bio.trim() || null,
          is_available: isAvailable,
        });
        setFeedback({
          type: 'success',
          text: `Đã tạo tài khoản và hồ sơ bác sĩ ${fullName.trim()} thành công.`,
        });
      }
      setModalOpen(false);
      await fetchDoctors();
    } catch (error) {
      setModalError(getApiErrorMessage(error, 'Lưu thông tin bác sĩ thất bại'));
      setFieldErrors(getApiFieldErrors(error));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (doc: AdminDoctorItem) => {
    setFeedback(null);
    try {
      await patchAdminDoctorApi(doc.id, { is_available: !doc.is_available });
      setFeedback({
        type: 'success',
        text: doc.is_available
          ? `Đã chuyển ${doc.full_name} sang trạng thái tạm ngưng nhận lịch.`
          : `Đã bật trạng thái sẵn sàng nhận lịch cho ${doc.full_name}.`,
      });
      await fetchDoctors();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(error, 'Không thể cập nhật trạng thái bác sĩ'),
      });
    }
  };

  return (
    <AppLayout
      title="Quản lý Bác sĩ"
      subtitle="Thêm mới tài khoản & hồ sơ bác sĩ (Transaction 2 bảng), phân chuyên khoa và quản lý lịch nhận khám"
      actions={
        <button type="button" onClick={openCreateModal} className="clinic-btn-primary">
          <Plus className="w-4 h-4" />
          Thêm bác sĩ
        </button>
      }
    >
      <div className="space-y-4">
        {feedback && (
          <div
            className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-3 ${
              feedback.type === 'success'
                ? 'bg-status-confirmedBg border-emerald-200 text-status-confirmedText'
                : 'bg-status-dangerBg border-red-200 text-status-dangerText'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs underline opacity-80 hover:opacity-100"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <section className="clinic-card p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
              className="clinic-input pl-9"
            />
          </div>

          <select
            value={specialtyFilter}
            onChange={(e) => {
              setSpecialtyFilter(e.target.value);
              setPage(1);
            }}
            className="clinic-input w-full sm:w-52"
            aria-label="Lọc theo chuyên khoa"
          >
            <option value="">Tất cả chuyên khoa</option>
            {specialties.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={availabilityFilter}
            onChange={(e) => {
              setAvailabilityFilter(e.target.value as 'all' | 'true' | 'false');
              setPage(1);
            }}
            className="clinic-input w-full sm:w-44"
            aria-label="Lọc theo nhận lịch"
          >
            <option value="all">Mọi trạng thái lịch</option>
            <option value="true">Đang nhận lịch</option>
            <option value="false">Tạm ngưng</option>
          </select>
        </section>

        {/* Table */}
        <section className="clinic-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-page text-xs font-medium text-ink-muted">
                  <th className="py-3 px-4 min-w-[240px]">Bác sĩ</th>
                  <th className="py-3 px-4 whitespace-nowrap">Chuyên khoa</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Kinh nghiệm</th>
                  <th className="py-3 px-4 whitespace-nowrap">Nhận lịch khám</th>
                  <th className="py-3 px-4 whitespace-nowrap">Tài khoản</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-ink-muted">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        Đang tải danh sách bác sĩ...
                      </span>
                    </td>
                  </tr>
                ) : doctors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-ink-muted">
                      Không tìm thấy bác sĩ nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  doctors.map((doc) => (
                    <tr key={doc.id} className="hover:bg-page/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-primary-light border border-primary/20 text-primary text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(doc.full_name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-ink truncate">{doc.full_name}</p>
                            <p className="text-xs text-ink-muted truncate">
                              {doc.email}
                              {doc.phone ? ` · ${doc.phone}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge variant="primary" label={doc.specialty_name} />
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-ink">
                        {doc.experience_years} năm
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleAvailability(doc)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
                          title="Nhấn để bật/tắt trạng thái nhận lịch khám"
                        >
                          {doc.is_available ? (
                            <>
                              <ToggleRight className="w-5 h-5 text-primary" />
                              <span className="text-status-confirmedText">Sẵn sàng</span>
                            </>
                          ) : (
                            <>
                              <ToggleLeft className="w-5 h-5 text-ink-muted" />
                              <span className="text-ink-muted">Tạm ngưng</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          variant={doc.is_active ? 'confirmed' : 'danger'}
                          label={doc.is_active ? 'Hoạt động' : 'Đã khóa'}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(doc)}
                          className="h-8 px-2.5 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Chỉnh sửa
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
            <span className="tabular-nums">
              Tổng cộng <strong className="text-ink">{pagination.total}</strong> bác sĩ · Trang{' '}
              <strong className="text-ink">
                {pagination.page}/{pagination.totalPages}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 rounded-lg border border-border bg-surface text-ink disabled:opacity-40 hover:bg-page"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 px-3 rounded-lg border border-border bg-surface text-ink disabled:opacity-40 hover:bg-page"
              >
                Sau
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Create / Edit Doctor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingDoctor ? 'Cập nhật hồ sơ Bác sĩ' : 'Thêm Bác sĩ mới'}
        subtitle={
          editingDoctor
            ? `Email tài khoản: ${editingDoctor.email}`
            : 'Tạo đồng thời tài khoản đăng nhập (DOCTOR) và hồ sơ bác sĩ trong 1 giao dịch nguyên tử'
        }
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {!editingDoctor && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="doc-email" className="text-[13px] font-medium text-ink">
                  Email đăng nhập <span className="text-status-dangerText">*</span>
                </label>
                <input
                  id="doc-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="bs.ten@antamclinic.vn"
                  className={`clinic-input ${fieldErrors.email ? 'border-status-dangerText' : ''}`}
                />
                {fieldErrors.email && (
                  <span className="text-xs text-status-dangerText">{fieldErrors.email}</span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="doc-password" className="text-[13px] font-medium text-ink">
                  Mật khẩu ban đầu <span className="text-status-dangerText">*</span>
                </label>
                <div className="relative">
                  <input
                    id="doc-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự (chữ + số)"
                    className={`clinic-input pr-10 ${
                      fieldErrors.password ? 'border-status-dangerText' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 w-10 flex items-center justify-center text-ink-muted hover:text-ink"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <span className="text-xs text-status-dangerText">{fieldErrors.password}</span>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="doc-fullname" className="text-[13px] font-medium text-ink">
                Họ và tên <span className="text-status-dangerText">*</span>
              </label>
              <input
                id="doc-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="BS. CKI Nguyễn Văn A"
                className={`clinic-input ${
                  fieldErrors.full_name ? 'border-status-dangerText' : ''
                }`}
              />
              {fieldErrors.full_name && (
                <span className="text-xs text-status-dangerText">{fieldErrors.full_name}</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="doc-phone" className="text-[13px] font-medium text-ink">
                Số điện thoại
              </label>
              <input
                id="doc-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0902000010"
                className={`clinic-input tabular-nums ${
                  fieldErrors.phone ? 'border-status-dangerText' : ''
                }`}
              />
              {fieldErrors.phone && (
                <span className="text-xs text-status-dangerText">{fieldErrors.phone}</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="doc-specialty" className="text-[13px] font-medium text-ink">
                Chuyên khoa <span className="text-status-dangerText">*</span>
              </label>
              <select
                id="doc-specialty"
                value={specialtyId}
                onChange={(e) => setSpecialtyId(e.target.value)}
                className={`clinic-input ${
                  fieldErrors.specialty_id ? 'border-status-dangerText' : ''
                }`}
              >
                <option value="">-- Chọn chuyên khoa --</option>
                {specialties.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {!s.is_active ? ' (Ngừng hoạt động)' : ''}
                  </option>
                ))}
              </select>
              {fieldErrors.specialty_id && (
                <span className="text-xs text-status-dangerText">{fieldErrors.specialty_id}</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="doc-exp-years" className="text-[13px] font-medium text-ink">
                  Kinh nghiệm (năm)
                </label>
                <input
                  id="doc-exp-years"
                  type="number"
                  min={0}
                  max={70}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className={`clinic-input tabular-nums ${
                    fieldErrors.experience_years ? 'border-status-dangerText' : ''
                  }`}
                />
                {fieldErrors.experience_years && (
                  <span className="text-xs text-status-dangerText">
                    {fieldErrors.experience_years}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="doc-gender" className="text-[13px] font-medium text-ink">
                  Giới tính
                </label>
                <select
                  id="doc-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender | '')}
                  className="clinic-input"
                >
                  <option value="">-- Chọn --</option>
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="doc-bio-modal" className="text-[13px] font-medium text-ink">
              Giới thiệu chuyên môn
            </label>
            <textarea
              id="doc-bio-modal"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Bằng cấp, lĩnh vực chuyên sâu, quá trình công tác..."
              className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
              />
              <span>Sẵn sàng nhận lịch khám</span>
            </label>

            {editingDoctor && (
              <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                />
                <span>Tài khoản đang hoạt động</span>
              </label>
            )}
          </div>

          {modalError && <p className="text-xs text-status-dangerText">{modalError}</p>}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="clinic-btn-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={saving} className="clinic-btn-primary">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingDoctor ? 'Lưu thay đổi' : 'Tạo bác sĩ'}
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
