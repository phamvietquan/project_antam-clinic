import { Link } from 'react-router-dom';
import { CalendarClock, ClipboardList, Stethoscope, UserCircle } from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../contexts/AuthContext';

export function DoctorDashboardPage() {
  const { user } = useAuth();
  const profile = user?.doctor_profile;

  return (
    <AppLayout
      title={`Xin chào, ${user?.full_name ?? 'Bác sĩ'}`}
      subtitle="Cổng làm việc Bác sĩ — An Tâm Clinic"
      actions={
        <Link to="/profile" className="clinic-btn-primary">
          <UserCircle className="w-4 h-4" />
          Cập nhật hồ sơ chuyên môn
        </Link>
      }
    >
      <div className="space-y-6">
        <section className="clinic-card p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1">
            <p className="text-xs text-ink-muted">Chuyên khoa phụ trách</p>
            <p className="text-base font-semibold text-ink">
              {profile?.specialty_name ?? 'Chưa phân khoa'}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-ink-muted">Kinh nghiệm công tác</p>
            <p className="text-base font-semibold text-ink tabular-nums">
              {profile?.experience_years ?? 0} năm
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-ink-muted">Trạng thái nhận lịch</p>
            <div className="pt-0.5">
              <StatusBadge
                variant={profile?.is_available ? 'confirmed' : 'pending'}
                label={profile?.is_available ? 'Đang sẵn sàng nhận lịch' : 'Tạm ngưng nhận lịch'}
              />
            </div>
          </div>

          {profile?.bio && (
            <div className="md:col-span-3 pt-4 border-t border-border">
              <p className="text-xs font-medium text-ink-muted mb-1">Giới thiệu chuyên môn</p>
              <p className="text-sm text-ink-secondary leading-relaxed">{profile.bio}</p>
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="clinic-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-primary font-medium text-sm">
              <CalendarClock className="w-4 h-4" />
              Hàng đợi khám hôm nay (Tuần 2 — T09)
            </div>
            <p className="text-sm text-ink-secondary">
              Hiển thị danh sách bệnh nhân đã xác nhận lịch khám công bằng theo đúng khung giờ đặt.
            </p>
          </div>

          <div className="clinic-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-primary font-medium text-sm">
              <ClipboardList className="w-4 h-4" />
              Phiếu khám, Đơn thuốc điện tử & AI Tóm tắt (Tuần 2–3)
            </div>
            <p className="text-sm text-ink-secondary">
              Xem tóm tắt tiền sử bệnh án cũ (AI #2 có Cache DB), kê đơn thuốc điện tử và nhập phí khám thực tế.
            </p>
          </div>
        </section>

        <section className="clinic-card p-5 flex items-center gap-3 bg-primary-light/60 border-primary/20">
          <Stethoscope className="w-5 h-5 text-primary shrink-0" />
          <p className="text-sm text-ink-secondary">
            Bạn có thể cập nhật thông tin liên hệ, số năm kinh nghiệm và giới thiệu chuyên môn tại trang{' '}
            <Link to="/profile" className="font-medium text-primary hover:underline">
              Hồ sơ bác sĩ
            </Link>
            .
          </p>
        </section>
      </div>
    </AppLayout>
  );
}
