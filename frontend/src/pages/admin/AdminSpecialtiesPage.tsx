import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import {
  createAdminSpecialtyApi,
  deleteAdminSpecialtyApi,
  getAdminSpecialtiesApi,
  updateAdminSpecialtyApi,
} from '../../api/catalog.api';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { PaginationMeta, SpecialtyItem } from '../../types/catalog';

export function AdminSpecialtiesPage() {
  const [items, setItems] = useState<SpecialtyItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'true' | 'false'>('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SpecialtyItem | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Delete confirm modal
  const [deleteTarget, setDeleteTarget] = useState<SpecialtyItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSpecialties = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminSpecialtiesApi({
        search: search.trim() || undefined,
        isActive: statusFilter === 'all' ? undefined : statusFilter,
        page,
        limit: 10,
      });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error, 'Không thể tải danh sách chuyên khoa') });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchSpecialties();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchSpecialties]);

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setDescription('');
    setIsActive(true);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (item: SpecialtyItem) => {
    setEditingItem(item);
    setName(item.name);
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
      setFieldErrors({ name: 'Tên chuyên khoa tối thiểu 2 ký tự' });
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await updateAdminSpecialtyApi(editingItem.id, {
          name: name.trim(),
          description: description.trim() || null,
          is_active: isActive,
        });
        setFeedback({ type: 'success', text: `Đã cập nhật chuyên khoa "${name.trim()}".` });
      } else {
        await createAdminSpecialtyApi({
          name: name.trim(),
          description: description.trim() || null,
          is_active: isActive,
        });
        setFeedback({ type: 'success', text: `Đã thêm chuyên khoa "${name.trim()}".` });
      }
      setModalOpen(false);
      await fetchSpecialties();
    } catch (error) {
      setModalError(getApiErrorMessage(error, 'Lưu chuyên khoa thất bại'));
      setFieldErrors(getApiFieldErrors(error));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: SpecialtyItem) => {
    setFeedback(null);
    try {
      await updateAdminSpecialtyApi(item.id, { is_active: !item.is_active });
      setFeedback({
        type: 'success',
        text: item.is_active
          ? `Đã tạm ngừng chuyên khoa "${item.name}".`
          : `Đã kích hoạt lại chuyên khoa "${item.name}".`,
      });
      await fetchSpecialties();
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error, 'Không thể đổi trạng thái') });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const result = await deleteAdminSpecialtyApi(deleteTarget.id);
      setFeedback({ type: 'success', text: result.message });
      setDeleteTarget(null);
      await fetchSpecialties();
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error, 'Không thể xóa chuyên khoa') });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout
      title="Quản lý Chuyên khoa"
      subtitle="Tên chuyên khoa là duy nhất; chuyên khoa đã có bác sĩ hoặc lịch hẹn sẽ không bị xóa cứng"
      actions={
        <button type="button" onClick={openCreateModal} className="clinic-btn-primary">
          <Plus className="w-4 h-4" />
          Thêm chuyên khoa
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
              placeholder="Tìm theo tên hoặc mô tả chuyên khoa..."
              className="clinic-input pl-9"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'true' | 'false');
              setPage(1);
            }}
            className="clinic-input w-full sm:w-48"
            aria-label="Lọc theo trạng thái"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Ngừng hoạt động</option>
          </select>
        </section>

        {/* Table */}
        <section className="clinic-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-page text-xs font-medium text-ink-muted">
                  <th className="py-3 px-4 w-14">ID</th>
                  <th className="py-3 px-4 min-w-[180px]">Tên chuyên khoa</th>
                  <th className="py-3 px-4 min-w-[260px]">Mô tả</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Bác sĩ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Lịch hẹn</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-ink-muted">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        Đang tải danh sách chuyên khoa...
                      </span>
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-ink-muted">
                      Không tìm thấy chuyên khoa nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="hover:bg-page/60 transition-colors">
                      <td className="py-3.5 px-4 text-ink-muted tabular-nums">#{item.id}</td>
                      <td className="py-3.5 px-4 font-medium text-ink">{item.name}</td>
                      <td className="py-3.5 px-4 text-ink-secondary">
                        <p className="line-clamp-2">{item.description || '—'}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-ink">
                        {item.doctor_count}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-ink">
                        {item.appointment_count}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          variant={item.is_active ? 'confirmed' : 'completed'}
                          label={item.is_active ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Chỉnh sửa"
                            className="h-8 px-2.5 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(item)}
                            title={item.is_active ? 'Tắt hoạt động' : 'Bật hoạt động'}
                            className="h-8 w-8 rounded-lg border border-border bg-surface text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center justify-center"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            title="Xóa / Ngừng hoạt động"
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
              Tổng cộng <strong className="text-ink">{pagination.total}</strong> chuyên khoa · Trang{' '}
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

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingItem ? 'Cập nhật Chuyên khoa' : 'Thêm Chuyên khoa mới'}
        subtitle="Điền tên chuyên khoa duy nhất và mô tả phạm vi thăm khám"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="flex flex-col gap-1">
            <label htmlFor="spec-name" className="text-[13px] font-medium text-ink">
              Tên chuyên khoa <span className="text-status-dangerText">*</span>
            </label>
            <input
              id="spec-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Nội tổng quát, Nhi khoa..."
              className={`clinic-input ${fieldErrors.name ? 'border-status-dangerText' : ''}`}
            />
            {fieldErrors.name && (
              <span className="text-xs text-status-dangerText">{fieldErrors.name}</span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="spec-desc" className="text-[13px] font-medium text-ink">
              Mô tả chuyên khoa
            </label>
            <textarea
              id="spec-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả các nhóm triệu chứng và dịch vụ khám thuộc chuyên khoa..."
              className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            {fieldErrors.description && (
              <span className="text-xs text-status-dangerText">{fieldErrors.description}</span>
            )}
          </div>

          <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
            />
            <span>Đang hoạt động (hiển thị cho bệnh nhân đặt lịch)</span>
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
              {editingItem ? 'Lưu thay đổi' : 'Tạo chuyên khoa'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Xác nhận xóa chuyên khoa"
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              Bạn có chắc chắn muốn xóa chuyên khoa{' '}
              <strong className="text-ink">{deleteTarget.name}</strong>?
            </p>
            {(deleteTarget.doctor_count > 0 || deleteTarget.appointment_count > 0) && (
              <div className="p-3 rounded-lg bg-status-pendingBg text-status-pendingText text-xs">
                Chuyên khoa này đang có{' '}
                <strong className="tabular-nums">{deleteTarget.doctor_count}</strong> bác sĩ và{' '}
                <strong className="tabular-nums">{deleteTarget.appointment_count}</strong> lịch hẹn.
                Hệ thống sẽ chỉ chuyển sang trạng thái ngừng hoạt động thay vì xóa vĩnh viễn.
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
