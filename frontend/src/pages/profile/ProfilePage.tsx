import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Save, Stethoscope, User } from 'lucide-react';
import { updateDoctorProfileApi, updateMeApi } from '../../api/auth.api';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../contexts/AuthContext';
import { Gender } from '../../types/auth';
import { getInitials, getRoleLabel } from '../../utils/role';

export function ProfilePage() {
  const { user, setUserState } = useAuth();

  // Basic user profile state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [savingBasic, setSavingBasic] = useState(false);
  const [basicSuccess, setBasicSuccess] = useState<string | null>(null);
  const [basicError, setBasicError] = useState<string | null>(null);
  const [basicFieldErrors, setBasicFieldErrors] = useState<Record<string, string>>({});

  // Doctor professional profile state
  const [experienceYears, setExperienceYears] = useState('0');
  const [bio, setBio] = useState('');
  const [savingDoctor, setSavingDoctor] = useState(false);
  const [doctorSuccess, setDoctorSuccess] = useState<string | null>(null);
  const [doctorError, setDoctorError] = useState<string | null>(null);
  const [doctorFieldErrors, setDoctorFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name ?? '');
    setPhone(user.phone ?? '');
    setGender(user.gender ?? '');
    setDateOfBirth(user.date_of_birth ?? '');
    setAddress(user.address ?? '');

    if (user.doctor_profile) {
      setExperienceYears(String(user.doctor_profile.experience_years ?? 0));
      setBio(user.doctor_profile.bio ?? '');
    }
  }, [user]);

  if (!user) return null;

  const handleSaveBasic = async (e: FormEvent) => {
    e.preventDefault();
    setBasicError(null);
    setBasicSuccess(null);
    setBasicFieldErrors({});

    if (fullName.trim().length < 2) {
      setBasicFieldErrors({ full_name: 'Họ và tên tối thiểu 2 ký tự' });
      return;
    }

    setSavingBasic(true);
    try {
      const updated = await updateMeApi({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        gender: gender || null,
        date_of_birth: dateOfBirth || null,
        address: address.trim() || null,
      });
      setUserState(updated);
      setBasicSuccess('Đã cập nhật thông tin cá nhân thành công.');
    } catch (error) {
      setBasicError(getApiErrorMessage(error, 'Cập nhật hồ sơ thất bại'));
      setBasicFieldErrors(getApiFieldErrors(error));
    } finally {
      setSavingBasic(false);
    }
  };

  const handleSaveDoctor = async (e: FormEvent) => {
    e.preventDefault();
    setDoctorError(null);
    setDoctorSuccess(null);
    setDoctorFieldErrors({});

    const parsedExp = Number(experienceYears);
    if (!Number.isInteger(parsedExp) || parsedExp < 0 || parsedExp > 70) {
      setDoctorFieldErrors({ experience_years: 'Số năm kinh nghiệm phải là số nguyên từ 0 đến 70' });
      return;
    }

    setSavingDoctor(true);
    try {
      const updated = await updateDoctorProfileApi({
        experience_years: parsedExp,
        bio: bio.trim() || null,
      });
      setUserState(updated);
      setDoctorSuccess('Đã cập nhật hồ sơ chuyên môn bác sĩ thành công.');
    } catch (error) {
      setDoctorError(getApiErrorMessage(error, 'Cập nhật hồ sơ chuyên môn thất bại'));
      setDoctorFieldErrors(getApiFieldErrors(error));
    } finally {
      setSavingDoctor(false);
    }
  };

  return (
    <AppLayout
      title="Hồ sơ cá nhân"
      subtitle="Quản lý thông tin liên hệ và hồ sơ tài khoản của bạn tại An Tâm Clinic"
    >
      <div className="space-y-6 max-w-3xl">
        {/* Account Overview */}
        <section className="clinic-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="w-14 h-14 rounded-lg object-cover border border-border"
              />
            ) : (
              <div className="w-14 h-14 rounded-lg bg-primary-light border border-primary/20 flex items-center justify-center text-lg font-semibold text-primary">
                {getInitials(user.full_name)}
              </div>
            )}
            <div>
              <h2 className="text-base font-semibold text-ink">{user.full_name}</h2>
              <p className="text-sm text-ink-secondary">{user.email}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <StatusBadge variant="primary" label={getRoleLabel(user.role)} />
                {!user.has_password && (
                  <StatusBadge variant="completed" label="Tài khoản Google" />
                )}
              </div>
            </div>
          </div>

          {user.doctor_profile && (
            <div className="text-left sm:text-right">
              <p className="text-xs text-ink-muted">Chuyên khoa phụ trách</p>
              <p className="text-sm font-semibold text-ink">
                {user.doctor_profile.specialty_name ?? 'Chưa phân khoa'}
              </p>
              <div className="mt-1">
                <StatusBadge
                  variant={user.doctor_profile.is_available ? 'confirmed' : 'pending'}
                  label={
                    user.doctor_profile.is_available ? 'Đang nhận lịch khám' : 'Tạm ngưng nhận lịch'
                  }
                />
              </div>
            </div>
          )}
        </section>

        {user.needs_phone && (
          <div className="p-4 rounded-lg bg-status-pendingBg border border-amber-200 text-status-pendingText text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Tài khoản của bạn chưa có số điện thoại liên hệ. Vui lòng bổ sung số điện thoại để
              phòng khám tiện liên lạc khi xác nhận lịch khám.
            </span>
          </div>
        )}

        {/* Basic Personal Profile Form */}
        <section className="clinic-card p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-border">
            <User className="w-4 h-4 text-primary" />
            <h3 className="text-base font-semibold text-ink">Thông tin cá nhân</h3>
          </div>

          {basicSuccess && (
            <div className="px-3.5 py-2.5 rounded-lg bg-status-confirmedBg text-status-confirmedText text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{basicSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSaveBasic} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="prof-fullname" className="text-[13px] font-medium text-ink">
                  Họ và tên <span className="text-status-dangerText">*</span>
                </label>
                <input
                  id="prof-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={`clinic-input ${
                    basicFieldErrors.full_name ? 'border-status-dangerText' : ''
                  }`}
                />
                {basicFieldErrors.full_name && (
                  <span className="text-xs text-status-dangerText">
                    {basicFieldErrors.full_name}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="prof-email" className="text-[13px] font-medium text-ink">
                  Email (không thể thay đổi)
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="clinic-input bg-page text-ink-muted cursor-not-allowed"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="prof-phone" className="text-[13px] font-medium text-ink">
                  Số điện thoại
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                  className={`clinic-input tabular-nums ${
                    basicFieldErrors.phone ? 'border-status-dangerText' : ''
                  }`}
                />
                {basicFieldErrors.phone && (
                  <span className="text-xs text-status-dangerText">{basicFieldErrors.phone}</span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="prof-gender" className="text-[13px] font-medium text-ink">
                  Giới tính
                </label>
                <select
                  id="prof-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender | '')}
                  className="clinic-input"
                >
                  <option value="">-- Chưa chọn --</option>
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="prof-dob" className="text-[13px] font-medium text-ink">
                  Ngày sinh
                </label>
                <input
                  id="prof-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className={`clinic-input tabular-nums ${
                    basicFieldErrors.date_of_birth ? 'border-status-dangerText' : ''
                  }`}
                />
                {basicFieldErrors.date_of_birth && (
                  <span className="text-xs text-status-dangerText">
                    {basicFieldErrors.date_of_birth}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="prof-address" className="text-[13px] font-medium text-ink">
                  Địa chỉ
                </label>
                <input
                  id="prof-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
                  className={`clinic-input ${
                    basicFieldErrors.address ? 'border-status-dangerText' : ''
                  }`}
                />
                {basicFieldErrors.address && (
                  <span className="text-xs text-status-dangerText">{basicFieldErrors.address}</span>
                )}
              </div>
            </div>

            {basicError && <p className="text-xs text-status-dangerText">{basicError}</p>}

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={savingBasic} className="clinic-btn-primary">
                {savingBasic ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Lưu thông tin cá nhân
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Doctor Professional Profile Form (only for DOCTOR role per FR-02) */}
        {user.role === 'DOCTOR' && user.doctor_profile && (
          <section className="clinic-card p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Stethoscope className="w-4 h-4 text-primary" />
              <h3 className="text-base font-semibold text-ink">Hồ sơ chuyên môn Bác sĩ</h3>
            </div>

            {doctorSuccess && (
              <div className="px-3.5 py-2.5 rounded-lg bg-status-confirmedBg text-status-confirmedText text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{doctorSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveDoctor} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[13px] font-medium text-ink">
                    Chuyên khoa (Quản trị viên phân công)
                  </label>
                  <input
                    type="text"
                    value={user.doctor_profile.specialty_name ?? ''}
                    disabled
                    className="clinic-input bg-page text-ink-muted cursor-not-allowed"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="doc-exp" className="text-[13px] font-medium text-ink">
                    Số năm kinh nghiệm
                  </label>
                  <input
                    id="doc-exp"
                    type="number"
                    min={0}
                    max={70}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className={`clinic-input tabular-nums ${
                      doctorFieldErrors.experience_years ? 'border-status-dangerText' : ''
                    }`}
                  />
                  {doctorFieldErrors.experience_years && (
                    <span className="text-xs text-status-dangerText">
                      {doctorFieldErrors.experience_years}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="doc-bio" className="text-[13px] font-medium text-ink">
                  Giới thiệu chuyên môn & quá trình công tác
                </label>
                <textarea
                  id="doc-bio"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Mô tả kinh nghiệm khám chữa bệnh, lĩnh vực chuyên sâu..."
                  className="w-full px-3 py-2.5 rounded-lg bg-surface border border-border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
                {doctorFieldErrors.bio && (
                  <span className="text-xs text-status-dangerText">{doctorFieldErrors.bio}</span>
                )}
              </div>

              {doctorError && <p className="text-xs text-status-dangerText">{doctorError}</p>}

              <div className="flex justify-end pt-2">
                <button type="submit" disabled={savingDoctor} className="clinic-btn-primary">
                  {savingDoctor ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Đang lưu...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Lưu hồ sơ chuyên môn
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </AppLayout>
  );
}
