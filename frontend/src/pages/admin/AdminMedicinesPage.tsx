import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Info,
  Loader2,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import {
  createAdminMedicineApi,
  deleteAdminMedicineApi,
  getAdminMedicinesApi,
  updateAdminMedicineApi,
} from '../../api/catalog.api';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import {
  MEDICINE_UNITS,
  MedicineItem,
  MedicineUnit,
  PaginationMeta,
} from '../../types/catalog';

export function AdminMedicinesPage() {
  const [items, setItems] = useState<MedicineItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState<MedicineUnit | ''>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'true' | 'false'>('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MedicineItem | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<MedicineUnit>('Viên');
  const [defaultDosage, setDefaultDosage] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Delete confirm modal
  const [deleteTarget, setDeleteTarget] = useState<MedicineItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminMedicinesApi({
        search: search.trim() || undefined,
        unit: unitFilter || undefined,
        isActive: statusFilter === 'all' ? undefined : statusFilter,
        page,
        limit: 12,
      });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error, 'Không thể tải danh mục thuốc') });
    } finally {
      setLoading(false);
    }
  }, [search, unitFilter, statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchMedicines();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchMedicines]);

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setUnit('Viên');
    setDefaultDosage('');
    setDescription('');
    setIsActive(true);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (item: MedicineItem) => {
    setEditingItem(item);
    setName(item.name);
    setUnit(item.unit);
    setDefaultDosage(item.default_dosage ?? '');
    setDescription(item.description ?? '');
    setIsActive(item.is_active);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setFieldErrors({});

    if (name.trim().length < 2) {
      setFieldErrors({ name: 'Tên thuốc tối thiểu 2 ký tự' });
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await updateAdminMedicineApi(editingItem.id, {
          name: name.trim(),
          unit,
          default_dosage: defaultDosage.trim() || null,
          description: description.trim() || null,
          is_active: isActive,
        });
        setFeedback({ type: 'success', text: `Đã cập nhật thuốc "${name.trim()}".` });
      } else {
        await createAdminMedicineApi({
          name: name.trim(),
          unit,
          default_dosage: defaultDosage.trim() || null,
          description: description.trim() || null,
          is_active: isActive,
        });
        setFeedback({ type: 'success', text: `Đã thêm thuốc "${name.trim()}" vào danh mục.` });
      }
      setModalOpen(false);
      await fetchMedicines();
    } catch (error) {
      setModalError(getApiErrorMessage(error, 'Lưu thông tin thuốc thất bại'));
      setFieldErrors(getApiFieldErrors(error));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: MedicineItem) => {
    setFeedback(null);
    try {
      await updateAdminMedicineApi(item.id, { is_active: !item.is_active });
      setFeedback({
        type: 'success',
        text: item.is_active
          ? `Đã ngừng sử dụng thuốc "${item.name}".`
          : `Đã kích hoạt lại thuốc "${item.name}".`,
      });
      await fetchMedicines();
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error, 'Không thể đổi trạng thái') });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const result = await deleteAdminMedicineApi(deleteTarget.id);
      setFeedback({ type: 'success', text: result.message });
      setDeleteTarget(null);
      await fetchMedicines();
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error, 'Không thể xóa thuốc') });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout
      title="Danh mục Thuốc tham khảo"
      subtitle="Phục vụ bác sĩ kê Đơn thuốc điện tử cho bệnh nhân tự mua ngoài — không quản lý tồn kho và giá thuốc"
      actions={
        <button type="button" onClick={openCreateModal} className="clinic-btn-primary">
          <Plus className="w-4 h-4" />
          Thêm thuốc
        </button>
      }
    >
      <div className="space-y-4">
        <div className="px-4 py-3 rounded-lg bg-primary-light border border-primary/20 text-xs text-primary flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Phòng khám An Tâm không bán thuốc. Danh mục này chỉ lưu tên thuốc, đơn vị tính và liều
            dùng gợi ý để bác sĩ kê đơn điện tử nhanh chóng và chuẩn xác.
          </span>
        </div>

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

        {/* Filters */}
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
              placeholder="Tìm theo tên thuốc, liều gợi ý hoặc công dụng..."
              className="clinic-input pl-9"
            />
          </div>

          <select
            value={unitFilter}
            onChange={(e) => {
              setUnitFilter(e.target.value as MedicineUnit | '');
              setPage(1);
            }}
            className="clinic-input w-full sm:w-40"
            aria-label="Lọc theo đơn vị tính"
          >
            <option value="">Tất cả đơn vị</option>
            {MEDICINE_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'true' | 'false');
              setPage(1);
            }}
            className="clinic-input w-full sm:w-44"
            aria-label="Lọc theo trạng thái"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="true">Đang sử dụng</option>
            <option value="false">Ngừng sử dụng</option>
          </select>
        </section>

        {/* Table */}
        <section className="clinic-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-page text-xs font-medium text-ink-muted">
                  <th className="py-3 px-4 min-w-[200px]">Tên thuốc</th>
                  <th className="py-3 px-4 whitespace-nowrap">Đơn vị</th>
                  <th className="py-3 px-4 min-w-[240px]">Liều dùng gợi ý</th>
                  <th className="py-3 px-4 min-w-[180px]">Mô tả</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-ink-muted">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        Đang tải danh mục thuốc...
                      </span>
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-ink-muted">
                      Không tìm thấy thuốc nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="hover:bg-page/60 transition-colors">
                      <td className="py-3.5 px-4 font-medium text-ink">{item.name}</td>
                      <td className="py-3.5 px-4">
                        <StatusBadge variant="primary" label={item.unit} />
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary">
                        <p className="line-clamp-2">{item.default_dosage || '—'}</p>
                      </td>
                      <td className="py-3.5 px-4 text-ink-muted">
                        <p className="line-clamp-2">{item.description || '—'}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          variant={item.is_active ? 'confirmed' : 'completed'}
                          label={item.is_active ? 'Đang dùng' : 'Ngừng dùng'}
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="h-8 px-2.5 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(item)}
                            title={item.is_active ? 'Ngừng sử dụng' : 'Kích hoạt lại'}
                            className="h-8 w-8 rounded-lg border border-border bg-surface text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center justify-center"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            title="Xóa / Ngừng sử dụng"
                            className="h-8 w-8 rounded-lg border border-border bg-surface text-ink-secondary hover:text-status-dangerText hover:border-red-200 hover:bg-status-dangerBg inline-flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
              Tổng cộng <strong className="text-ink">{pagination.total}</strong> thuốc tham khảo ·
              Trang{' '}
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

      {/* Create / Edit Medicine Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingItem ? 'Cập nhật Thuốc tham khảo' : 'Thêm Thuốc vào danh mục'}
        subtitle="Chỉ lưu thông tin tham khảo kê đơn (tên, đơn vị, liều gợi ý, mô tả)"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 flex flex-col gap-1">
              <label htmlFor="med-name" className="text-[13px] font-medium text-ink">
                Tên thuốc <span className="text-status-dangerText">*</span>
              </label>
              <input
                id="med-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Paracetamol 500mg"
                className={`clinic-input ${fieldErrors.name ? 'border-status-dangerText' : ''}`}
              />
              {fieldErrors.name && (
                <span className="text-xs text-status-dangerText">{fieldErrors.name}</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="med-unit" className="text-[13px] font-medium text-ink">
                Đơn vị tính <span className="text-status-dangerText">*</span>
              </label>
              <select
                id="med-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as MedicineUnit)}
                className="clinic-input"
              >
                {MEDICINE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="med-dosage" className="text-[13px] font-medium text-ink">
              Liều dùng gợi ý
            </label>
            <input
              id="med-dosage"
              type="text"
              value={defaultDosage}
              onChange={(e) => setDefaultDosage(e.target.value)}
              placeholder="Ví dụ: Uống 1 viên/lần x 2 lần/ngày sau ăn"
              className="clinic-input"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="med-desc" className="text-[13px] font-medium text-ink">
              Mô tả / Công dụng tham khảo
            </label>
            <textarea
              id="med-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú ngắn gọn nhóm thuốc hoặc công dụng chính..."
              className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
            />
            <span>Đang sử dụng (hiển thị trong danh sách tra cứu của bác sĩ)</span>
          </label>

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
              {editingItem ? 'Lưu thay đổi' : 'Thêm thuốc'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Xác nhận xóa thuốc"
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              Bạn có chắc chắn muốn xóa thuốc{' '}
              <strong className="text-ink">{deleteTarget.name}</strong> khỏi danh mục tham khảo?
            </p>
            {deleteTarget.usage_count > 0 && (
              <div className="p-3 rounded-lg bg-status-pendingBg text-status-pendingText text-xs">
                Thuốc này đã được kê trong{' '}
                <strong className="tabular-nums">{deleteTarget.usage_count}</strong> mục đơn thuốc.
                Hệ thống sẽ chuyển thuốc sang trạng thái ngừng sử dụng thay vì xóa vĩnh viễn.
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="clinic-btn-secondary"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="h-10 px-4 rounded-lg bg-status-dangerText text-white text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Xác nhận
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
