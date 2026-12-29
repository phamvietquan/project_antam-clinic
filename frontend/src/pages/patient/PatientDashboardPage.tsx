import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  Loader2,
  Search,
  Stethoscope,
} from 'lucide-react';
import { getPublicDoctorsApi, getPublicSpecialtiesApi } from '../../api/catalog.api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../contexts/AuthContext';
import { PublicDoctorItem, SpecialtyItem } from '../../types/catalog';
import { getInitials } from '../../utils/role';

export function PatientDashboardPage() {
  const { user } = useAuth();
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [doctors, setDoctors] = useState<PublicDoctorItem[]>([]);
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState<number | ''>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSpecialties = async () => {
      try {
        const list = await getPublicSpecialtiesApi();
        setSpecialties(list);
      } catch {
        // Non-blocking
      }
    };
    void loadSpecialties();
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await getPublicDoctorsApi({
          specialtyId: selectedSpecialtyId === '' ? undefined : selectedSpecialtyId,
          search: search.trim() || undefined,
          page: 1,
          limit: 12,
        });
        if (active) setDoctors(res.items);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selectedSpecialtyId, search]);

  return (
    <AppLayout
      title={`Xin chào, ${user?.full_name ?? 'Bệnh nhân'}`}
      subtitle="Tra cứu chuyên khoa, đội ngũ bác sĩ và quản lý hồ sơ sức khỏe tại An Tâm Clinic"
      actions={
        <>
          <Link to="/patient/appointments" className="clinic-btn-secondary">
            <CalendarCheck className="w-4 h-4" />
            Lịch hẹn của tôi
          </Link>
          <Link to="/patient/booking" className="clinic-btn-primary">
            <CalendarPlus className="w-4 h-4" />
            Đặt lịch khám
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {user?.needs_phone && (
          <div className="p-4 rounded-lg bg-status-pendingBg border border-amber-200 text-status-pendingText text-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Vui lòng cập nhật số điện thoại trong hồ sơ cá nhân để thuận tiện khi đặt lịch khám.
              </span>
            </div>
            <Link
              to="/profile"
              className="text-xs font-semibold underline hover:opacity-80 whitespace-nowrap"
            >
              Cập nhật ngay
            </Link>
          </div>
        )}

        {/* Clinic Info Strip */}
        <section className="clinic-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Giờ khám ngoại trú tiêu chuẩn</p>
              <p className="text-xs text-ink-secondary tabular-nums">
                Sáng: 08:00, 09:00, 10:00, 11:00 · Chiều: 14:00, 15:00, 16:00 (Thứ 2 – Chủ nhật)
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/patient/booking" className="clinic-btn-primary">
              <CalendarPlus className="w-4 h-4" />
              Đặt lịch khám ngay
            </Link>
          </div>
        </section>

        {/* Specialties & Doctors Lookup */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-ink">
              Tra cứu Chuyên khoa & Đội ngũ Bác sĩ
            </h2>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tên bác sĩ hoặc chuyên khoa..."
                  className="clinic-input pl-9"
                />
              </div>
              <select
                value={selectedSpecialtyId}
                onChange={(e) =>
                  setSelectedSpecialtyId(e.target.value ? Number(e.target.value) : '')
                }
                className="clinic-input w-full sm:w-48"
                aria-label="Lọc theo chuyên khoa"
              >
                <option value="">Tất cả chuyên khoa</option>
                {specialties.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="clinic-card p-10 flex items-center justify-center gap-2 text-sm text-ink-muted">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              Đang tải danh sách bác sĩ...
            </div>
          ) : doctors.length === 0 ? (
            <div className="clinic-card p-10 text-center text-sm text-ink-muted">
              Không tìm thấy bác sĩ nào phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doctors.map((doc) => (
                <article key={doc.id} className="clinic-card p-5 space-y-3">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-lg bg-primary-light border border-primary/20 text-primary text-sm font-semibold flex items-center justify-center shrink-0">
                      {getInitials(doc.full_name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-ink truncate">{doc.full_name}</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <StatusBadge variant="primary" label={doc.specialty_name} />
                        <span className="text-xs text-ink-muted tabular-nums">
                          {doc.experience_years} năm kinh nghiệm
                        </span>
                      </div>
                    </div>
                  </div>
                  {doc.bio && (
                    <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                      {doc.bio}
                    </p>
                  )}
                  <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-status-confirmedText font-medium">
                      <Stethoscope className="w-3.5 h-3.5" />
                      Đang nhận lịch · Phí chốt sau khi khám
                    </span>
                    <Link
                      to={`/patient/booking?specialtyId=${doc.specialty_id}&doctorId=${doc.id}`}
                      className="h-8 px-3 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary-hover inline-flex items-center gap-1.5 transition-colors"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Đặt lịch
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
