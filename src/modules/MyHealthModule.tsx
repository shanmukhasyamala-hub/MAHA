import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  FileUp,
  HeartPulse,
  Pill,
  Plus,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { analyzeMedicalReportWithAI } from '../services/geminiService';
import type { HealthReport, Medicine } from '../types/maha';
import { calculateAge, computeMedicineAlerts, getAgeWellnessGuide, getTodayISO } from '../utils/healthLogic';

type HealthTab = 'medicines' | 'appointments' | 'reports' | 'wellness' | 'skinhair';

export const MyHealthModule: React.FC = () => {
  const {
    userData,
    geminiKey,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    markMedicineDose,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    addHealthReport,
    updateHealthReport,
    deleteHealthReport,
    addSkinLog,
    addHairLog,
    setActiveModule,
    pushToast,
  } = useMaha();

  const [tab, setTab] = useState<HealthTab>('medicines');
  const [medFilter, setMedFilter] = useState<'active' | 'completed'>('active');

  // Medicine Form State
  const [showMedForm, setShowMedForm] = useState(false);
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('1 tablet');
  const [medInstr, setMedInstr] = useState('After lunch');
  const [medDoctor, setMedDoctor] = useState('');
  const [medTotal, setMedTotal] = useState(30);
  const [medRemaining, setMedRemaining] = useState(30);
  const [medExpiry, setMedExpiry] = useState('');
  const [medMorning, setMedMorning] = useState(true);
  const [medAfternoon, setMedAfternoon] = useState(false);
  const [medNight, setMedNight] = useState(false);

  // Appointment Form State
  const [showApptForm, setShowApptForm] = useState(false);
  const [docName, setDocName] = useState('');
  const [docSpec, setDocSpec] = useState('General Physician');
  const [docHospital, setDocHospital] = useState('');
  const [docDate, setDocDate] = useState(getTodayISO());
  const [docTime, setDocTime] = useState('10:30');
  const [docPurpose, setDocPurpose] = useState('');
  const [docNotes, setDocNotes] = useState('');

  // Report Form State
  const [showReportForm, setShowReportForm] = useState(false);
  const [repTitle, setRepTitle] = useState('');
  const [repCategory, setRepCategory] = useState<HealthReport['category']>('CBC');
  const [repLab, setRepLab] = useState('');
  const [repDate, setRepDate] = useState(getTodayISO());
  const [repSummary, setRepSummary] = useState('');
  const [repFile, setRepFile] = useState<{ name: string; type: string; dataUrl: string; base64: string } | null>(null);
  const [aiConsentChecked, setAiConsentChecked] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  // Skin & Hair Form State
  const [skinConcerns, setSkinConcerns] = useState('Dryness');
  const [skinAm, setSkinAm] = useState('');
  const [skinPm, setSkinPm] = useState('');
  const [skinNotes, setSkinNotes] = useState('');
  const [hairConcerns, setHairConcerns] = useState('Hair fall');
  const [hairOil, setHairOil] = useState(true);
  const [hairWash, setHairWash] = useState(false);
  const [hairNotes, setHairNotes] = useState('');

  if (!userData) return null;

  const today = getTodayISO();
  const age = calculateAge(userData.profile.dateOfBirth);
  const wellnessGuide = getAgeWellnessGuide(age);

  const handleAddMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    addMedicine({
      name: medName.trim(),
      dosage: medDosage.trim() || '1 tablet',
      instructions: medInstr.trim() || 'As prescribed',
      doctorName: medDoctor.trim() || 'Family Physician',
      startDate: today,
      schedule: [
        { slot: 'morning', time: '08:00', enabled: medMorning },
        { slot: 'afternoon', time: '14:00', enabled: medAfternoon },
        { slot: 'night', time: '21:00', enabled: medNight },
      ],
      totalQuantity: Number(medTotal) || 30,
      remainingQuantity: Number(medRemaining) || 30,
      expiryDate: medExpiry,
      status: 'active',
    });
    setMedName('');
    setShowMedForm(false);
  };

  const handleAddAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;
    addAppointment({
      doctorName: docName.trim(),
      speciality: docSpec.trim() || 'General Physician',
      hospital: docHospital.trim() || 'Local Clinic',
      date: docDate,
      time: docTime,
      location: userData.profile.location,
      purpose: docPurpose.trim() || 'Consultation',
      notes: docNotes.trim(),
      status: 'upcoming',
    });
    setDocName('');
    setDocPurpose('');
    setDocNotes('');
    setShowApptForm(false);
  };

  const handleReportUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setRepFile({ name: file.name, type: file.type, dataUrl, base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleAddReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repTitle.trim()) return;
    addHealthReport({
      title: repTitle.trim(),
      category: repCategory,
      date: repDate,
      labName: repLab.trim() || 'Diagnostic Lab',
      fileName: repFile?.name,
      fileType: repFile?.type,
      fileDataUrl: repFile?.dataUrl,
      summary: repSummary.trim() || 'Uploaded privately for your records.',
      parameters: [],
      doctorQuestions: ['Are all values in this report appropriate for my current wellness routine?'],
      aiAnalyzed: false,
    });
    setRepTitle('');
    setRepSummary('');
    setRepFile(null);
    setShowReportForm(false);
  };

  const runReportAIAnalysis = async (report: HealthReport) => {
    if (!aiConsentChecked) {
      pushToast('Consent Required', 'Please check the consent box before requesting an AI report summary.', 'warning');
      return;
    }
    if (!geminiKey) {
      pushToast(
        'Gemini API Key Needed',
        'Please save your personal Gemini API key in Settings → AI Companion to analyze reports.',
        'warning'
      );
      setActiveModule('settings');
      return;
    }
    setAnalyzingId(report.id);
    try {
      const base64 = report.fileDataUrl?.includes(',') ? report.fileDataUrl.split(',')[1] : undefined;
      const result = await analyzeMedicalReportWithAI({
        apiKey: geminiKey,
        reportTitle: report.title,
        base64,
        mimeType: report.fileType,
        rawNotes: report.summary,
      });
      updateHealthReport(report.id, {
        summary: result.summary,
        parameters: result.parameters.length > 0 ? result.parameters : report.parameters,
        doctorQuestions: result.doctorQuestions.length > 0 ? result.doctorQuestions : report.doctorQuestions,
        aiAnalyzed: true,
      });
      pushToast('Report Summarized', 'Educational summary added. Always review directly with your doctor.', 'success');
    } catch (err) {
      pushToast('AI Analysis Failed', err instanceof Error ? err.message : 'Unable to analyze report.', 'warning');
    } finally {
      setAnalyzingId(null);
    }
  };

  const isTakenToday = (medId: string, slot: 'morning' | 'afternoon' | 'night') =>
    userData.medicineLogs.some(
      (l) => l.medicineId === medId && l.date === today && l.slot === slot && l.status === 'taken'
    );

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)]">
        {(
          [
            { id: 'medicines', label: 'Medicine Manager' },
            { id: 'appointments', label: 'Doctor Appointments' },
            { id: 'reports', label: 'Medical Reports' },
            { id: 'wellness', label: 'Age Wellness Guide' },
            { id: 'skinhair', label: 'Skin & Hair Studio' },
          ] as { id: HealthTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id
                ? 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                : 'text-[var(--maha-text-muted)] hover:text-[var(--maha-text)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MEDICINE MANAGER */}
      {tab === 'medicines' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--maha-surface-alt)]">
              {(['active', 'completed'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setMedFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                    medFilter === status ? 'bg-[var(--maha-surface)] shadow-xs' : 'text-[var(--maha-text-muted)]'
                  }`}
                >
                  {status} ({userData.medicines.filter((m) => m.status === status).length})
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowMedForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              <Plus className="w-4 h-4" />
              <span>Add Medicine</span>
            </button>
          </div>

          {showMedForm && (
            <form onSubmit={handleAddMedicine} className="maha-card p-5 space-y-4">
              <h3 className="font-display text-base font-semibold">Add New Medicine</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="med-name" className="block text-xs font-medium mb-1">Medicine Name *</label>
                  <input
                    id="med-name"
                    type="text"
                    required
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    placeholder="e.g. Vitamin D3 60K"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="med-dosage" className="block text-xs font-medium mb-1">Dosage</label>
                  <input
                    id="med-dosage"
                    type="text"
                    value={medDosage}
                    onChange={(e) => setMedDosage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="med-instr" className="block text-xs font-medium mb-1">Instructions</label>
                  <input
                    id="med-instr"
                    type="text"
                    value={medInstr}
                    onChange={(e) => setMedInstr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="med-doc" className="block text-xs font-medium mb-1">Doctor Name</label>
                  <input
                    id="med-doc"
                    type="text"
                    value={medDoctor}
                    onChange={(e) => setMedDoctor(e.target.value)}
                    placeholder="Dr. Padmavathi"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="med-qty" className="block text-xs font-medium mb-1">Total / Remaining Qty</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      id="med-qty"
                      type="number"
                      min={1}
                      value={medTotal}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setMedTotal(v);
                        setMedRemaining(v);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm font-mono-num"
                    />
                    <input
                      aria-label="Remaining quantity"
                      type="number"
                      min={0}
                      value={medRemaining}
                      onChange={(e) => setMedRemaining(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm font-mono-num"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="med-exp" className="block text-xs font-medium mb-1">Expiry Date</label>
                  <input
                    id="med-exp"
                    type="date"
                    value={medExpiry}
                    onChange={(e) => setMedExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="font-medium">Daily Schedule:</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={medMorning} onChange={(e) => setMedMorning(e.target.checked)} />
                  <span>Morning (08:00)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={medAfternoon} onChange={(e) => setMedAfternoon(e.target.checked)} />
                  <span>Afternoon (14:00)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={medNight} onChange={(e) => setMedNight(e.target.checked)} />
                  <span>Night (21:00)</span>
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowMedForm(false)} className="px-4 py-2 text-xs rounded-lg border border-[var(--maha-border)] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer" style={{ backgroundColor: 'var(--deity-accent)' }}>
                  Save Medicine
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userData.medicines
              .filter((m) => m.status === medFilter)
              .map((med: Medicine) => {
                const alerts = computeMedicineAlerts(med);
                return (
                  <div key={med.id} className="maha-card p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Pill className="w-4 h-4 text-[var(--deity-accent)]" />
                          <h3 className="font-semibold text-base">{med.name}</h3>
                        </div>
                        <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                          {med.dosage} · {med.instructions} · {med.doctorName}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${med.name}`}
                        onClick={() => deleteMedicine(med.id)}
                        className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Separate Stock & Expiry Status Readout */}
                    <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--maha-surface-alt)] text-xs">
                      <div>
                        <span className="text-[var(--maha-text-muted)] block">Stock Remaining</span>
                        <span className="font-mono-num font-semibold text-sm">
                          {med.remainingQuantity} / {med.totalQuantity}
                        </span>
                        <span className="block text-[11px] text-[var(--maha-text-muted)]">
                          ~{alerts.daysOfStockLeft} days left ({alerts.dosesPerDay}/day)
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--maha-text-muted)] block">Pack Expiry</span>
                        <span className="font-mono-num font-semibold text-sm">
                          {med.expiryDate || 'Not set'}
                        </span>
                        {alerts.daysUntilExpiry !== null && (
                          <span className="block text-[11px] text-[var(--maha-text-muted)]">
                            {alerts.isExpired
                              ? 'Expired — replace pack'
                              : `${alerts.daysUntilExpiry} days remaining`}
                          </span>
                        )}
                      </div>
                    </div>

                    {(alerts.isLowStock || alerts.isOutOfStock || alerts.isExpiringSoon || alerts.isExpired) && (
                      <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-lg">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          {alerts.isOutOfStock && 'Out of stock — refill immediately. '}
                          {alerts.isLowStock && `Low stock alert: only ${alerts.daysOfStockLeft} days left. `}
                          {alerts.isExpired && 'Medicine pack is past expiry date. '}
                          {alerts.isExpiringSoon && `Expiry alert: expires in ${alerts.daysUntilExpiry} days.`}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {med.schedule
                          .filter((s) => s.enabled)
                          .map((slot) => {
                            const taken = isTakenToday(med.id, slot.slot);
                            return (
                              <button
                                key={slot.slot}
                                type="button"
                                onClick={() => markMedicineDose(med.id, slot.slot, 'taken')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                                  taken
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                    : 'text-white'
                                }`}
                                style={!taken ? { backgroundColor: 'var(--deity-accent)' } : undefined}
                              >
                                {taken ? `✓ ${slot.slot} Taken` : `Take ${slot.slot} (${slot.time})`}
                              </button>
                            );
                          })}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateMedicine(med.id, {
                            status: med.status === 'active' ? 'completed' : 'active',
                          })
                        }
                        className="text-xs text-[var(--maha-text-muted)] hover:text-[var(--maha-text)] underline cursor-pointer"
                      >
                        {med.status === 'active' ? 'Mark Course Complete' : 'Reactivate'}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 2: DOCTOR APPOINTMENTS */}
      {tab === 'appointments' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--maha-text-muted)]">
              Every doctor appointment automatically syncs with My Calendar.
            </p>
            <button
              type="button"
              onClick={() => setShowApptForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Add Appointment</span>
            </button>
          </div>

          {showApptForm && (
            <form onSubmit={handleAddAppointment} className="maha-card p-5 space-y-4">
              <h3 className="font-display text-base font-semibold">Schedule Doctor Appointment</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="doc-name" className="block text-xs font-medium mb-1">Doctor Name *</label>
                  <input
                    id="doc-name"
                    type="text"
                    required
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="Dr. Anjali Devi"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="doc-spec" className="block text-xs font-medium mb-1">Speciality</label>
                  <input
                    id="doc-spec"
                    type="text"
                    value={docSpec}
                    onChange={(e) => setDocSpec(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="doc-hosp" className="block text-xs font-medium mb-1">Hospital / Clinic</label>
                  <input
                    id="doc-hosp"
                    type="text"
                    value={docHospital}
                    onChange={(e) => setDocHospital(e.target.value)}
                    placeholder="Apollo Clinic"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="doc-date" className="block text-xs font-medium mb-1">Date</label>
                  <input
                    id="doc-date"
                    type="date"
                    value={docDate}
                    onChange={(e) => setDocDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="doc-time" className="block text-xs font-medium mb-1">Time</label>
                  <input
                    id="doc-time"
                    type="time"
                    value={docTime}
                    onChange={(e) => setDocTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="doc-purpose" className="block text-xs font-medium mb-1">Purpose</label>
                  <input
                    id="doc-purpose"
                    type="text"
                    value={docPurpose}
                    onChange={(e) => setDocPurpose(e.target.value)}
                    placeholder="Routine checkup"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
              </div>
              <input
                type="text"
                value={docNotes}
                onChange={(e) => setDocNotes(e.target.value)}
                placeholder="Notes or questions to carry..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowApptForm(false)} className="px-4 py-2 text-xs rounded-lg border border-[var(--maha-border)] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer" style={{ backgroundColor: 'var(--deity-accent)' }}>
                  Save &amp; Sync to Calendar
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {userData.appointments.map((appt) => (
              <div key={appt.id} className="maha-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-[var(--deity-accent)]" />
                    <h3 className="font-semibold text-base">{appt.doctorName}</h3>
                    <span className="text-xs text-[var(--maha-text-muted)]">· {appt.status}</span>
                  </div>
                  <p className="text-xs text-[var(--maha-text-muted)] mt-1">
                    {appt.speciality} · {appt.hospital}
                  </p>
                  <p className="text-sm mt-1.5">{appt.purpose}</p>
                  {appt.notes && <p className="text-xs text-[var(--maha-text-muted)] mt-1">Note: {appt.notes}</p>}
                </div>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <div className="font-mono-num text-sm font-semibold text-[var(--deity-accent)]">
                    {appt.date} · {appt.time}
                  </div>
                  <div className="flex items-center gap-2">
                    {appt.status === 'upcoming' && (
                      <button
                        type="button"
                        onClick={() => updateAppointment(appt.id, { status: 'completed' })}
                        className="px-2.5 py-1 rounded-lg text-xs bg-[var(--maha-surface-alt)] hover:bg-[var(--deity-accent-soft)] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 inline mr-1" />
                        Complete
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Delete appointment with ${appt.doctorName}`}
                      onClick={() => deleteAppointment(appt.id)}
                      className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MEDICAL REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-5">
          <div className="maha-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-start gap-2.5 text-xs text-[var(--maha-text-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={aiConsentChecked}
                onChange={(e) => setAiConsentChecked(e.target.checked)}
                className="mt-0.5 accent-[var(--deity-accent)]"
              />
              <span>
                <strong>Medical AI Consent:</strong> I consent to sending a selected report to MAHA AI for an educational, non-diagnostic summary.
              </span>
            </label>
            <button
              type="button"
              onClick={() => setShowReportForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white shrink-0 cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              <FileUp className="w-4 h-4" />
              <span>Upload Report</span>
            </button>
          </div>

          {showReportForm && (
            <form onSubmit={handleAddReport} className="maha-card p-5 space-y-4">
              <h3 className="font-display text-base font-semibold">Upload Medical Report (PDF / JPG / PNG)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={repTitle}
                  onChange={(e) => setRepTitle(e.target.value)}
                  placeholder="Report title (e.g. Thyroid & Vitamin B12 Panel)"
                  className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                />
                <select
                  value={repCategory}
                  onChange={(e) => setRepCategory(e.target.value as HealthReport['category'])}
                  className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                >
                  {['CBC', 'Vitamin D', 'Vitamin B12', 'Thyroid', 'Blood Sugar', 'HbA1c', 'Lipid Profile', 'Other'].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
                <input
                  type="text"
                  value={repLab}
                  onChange={(e) => setRepLab(e.target.value)}
                  placeholder="Diagnostic Lab Name"
                  className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                />
                <input
                  type="date"
                  value={repDate}
                  onChange={(e) => setRepDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                />
              </div>
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg"
                onChange={handleReportUpload}
                className="text-xs text-[var(--maha-text-muted)]"
              />
              <textarea
                rows={2}
                value={repSummary}
                onChange={(e) => setRepSummary(e.target.value)}
                placeholder="Optional notes or key test values from your report..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowReportForm(false)} className="px-4 py-2 text-xs rounded-lg border border-[var(--maha-border)] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer" style={{ backgroundColor: 'var(--deity-accent)' }}>
                  Save Privately
                </button>
              </div>
            </form>
          )}

          {userData.healthReports.map((rep) => (
            <article key={rep.id} className="maha-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold">{rep.title}</h3>
                  <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                    {rep.category} · {rep.labName} · <span className="font-mono-num">{rep.date}</span>
                    {rep.fileName ? ` · ${rep.fileName}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={analyzingId === rep.id}
                    onClick={() => void runReportAIAnalysis(rep)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)] cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{analyzingId === rep.id ? 'Summarizing...' : 'Optional AI Summary'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete report ${rep.title}`}
                    onClick={() => deleteHealthReport(rep.id)}
                    className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[var(--maha-text)]">{rep.summary}</p>

              {rep.parameters.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--maha-border)] text-[var(--maha-text-muted)]">
                        <th className="py-2 pr-4 font-medium">Test Parameter</th>
                        <th className="py-2 pr-4 font-medium">Value</th>
                        <th className="py-2 pr-4 font-medium">Lab Reference</th>
                        <th className="py-2 font-medium">Status &amp; Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--maha-border)]">
                      {rep.parameters.map((p, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 pr-4 font-medium">{p.name}</td>
                          <td className="py-2.5 pr-4 font-mono-num font-semibold">
                            {p.value} {p.unit}
                          </td>
                          <td className="py-2.5 pr-4 font-mono-num text-[var(--maha-text-muted)]">
                            {p.referenceRange}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`font-medium ${
                                p.status === 'out-of-range'
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : p.status === 'borderline'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {p.status}
                            </span>
                            <span className="text-[var(--maha-text-muted)]"> · {p.simpleNote}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {rep.doctorQuestions.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[var(--maha-surface-alt)]">
                  <p className="text-xs font-semibold mb-1.5">Thoughtful Questions for Your Doctor:</p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--maha-text-muted)]">
                    {rep.doctorQuestions.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* TAB 4: AGE-BASED WELLNESS GUIDE */}
      {tab === 'wellness' && (
        <div className="space-y-5">
          <div className="deity-banner rounded-2xl p-6">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--deity-accent-strong)]">
              <HeartPulse className="w-4 h-4" />
              <span>{wellnessGuide.bracketLabel}</span>
              {age !== null && <span>· Calculated Age: {age}</span>}
            </div>
            <h3 className="font-display text-xl font-semibold mt-1">Educational Preventive Wellness Guide</h3>
            <p className="text-xs text-[var(--maha-text-muted)] mt-2 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[var(--deity-accent)]" />
              <span>{wellnessGuide.disclaimer}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {wellnessGuide.topics.map((topic) => (
              <div key={topic.title} className="maha-card p-5 space-y-2.5">
                <p className="text-xs font-medium text-[var(--deity-accent)]">{topic.focus}</p>
                <h4 className="font-display text-base font-semibold">{topic.title}</h4>
                <p className="text-sm text-[var(--maha-text)] leading-relaxed">{topic.guidance}</p>
                <p className="text-xs text-[var(--maha-text-muted)] pt-2 border-t border-[var(--maha-border)]">
                  Screening awareness: {topic.screeningNote}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SKIN & HAIR CARE STUDIO */}
      {tab === 'skinhair' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Skin Care */}
          <section className="maha-card p-5 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold">Skin Care Tracker</h3>
              <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                Track pigmentation, dark circles, dryness, oiliness, and AM/PM routines. Educational log only — not a dermatological diagnosis.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!skinAm.trim() && !skinPm.trim() && !skinNotes.trim()) return;
                addSkinLog({
                  date: today,
                  concerns: skinConcerns.split(',').map((s) => s.trim()).filter(Boolean),
                  amRoutine: skinAm.trim() || 'Gentle cleanse & SPF',
                  pmRoutine: skinPm.trim() || 'Cleanse & moisturize',
                  products: '',
                  notes: skinNotes.trim(),
                });
                setSkinAm('');
                setSkinPm('');
                setSkinNotes('');
              }}
              className="space-y-2.5"
            >
              <input
                type="text"
                value={skinConcerns}
                onChange={(e) => setSkinConcerns(e.target.value)}
                placeholder="Concerns (e.g. Dryness, Dark circles, Pigmentation)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <input
                type="text"
                value={skinAm}
                onChange={(e) => setSkinAm(e.target.value)}
                placeholder="AM Routine (cleanser, serum, sunscreen)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <input
                type="text"
                value={skinPm}
                onChange={(e) => setSkinPm(e.target.value)}
                placeholder="PM Routine (cleanse, moisturizer)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <input
                type="text"
                value={skinNotes}
                onChange={(e) => setSkinNotes(e.target.value)}
                placeholder="Daily skin comfort notes..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-medium text-white cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                Save Skin Log
              </button>
            </form>

            <div className="divide-y divide-[var(--maha-border)]">
              {userData.skinLogs.map((log) => (
                <div key={log.id} className="py-3 text-xs space-y-1">
                  <p className="font-semibold text-[var(--maha-text)]">
                    {log.date} · {log.concerns.join(', ')}
                  </p>
                  <p className="text-[var(--maha-text-muted)]">AM: {log.amRoutine}</p>
                  <p className="text-[var(--maha-text-muted)]">PM: {log.pmRoutine}</p>
                  {log.notes && <p className="text-[var(--maha-text)]">{log.notes}</p>}
                </div>
              ))}
            </div>
          </section>

          {/* Hair Care */}
          <section className="maha-card p-5 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold">Hair Care &amp; Oiling Schedule</h3>
              <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                Log hair fall, dandruff, dryness, warm oiling, and wash routines. Consult a dermatologist for persistent scalp concerns.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addHairLog({
                  date: today,
                  concerns: hairConcerns.split(',').map((s) => s.trim()).filter(Boolean),
                  oilingDone: hairOil,
                  washDone: hairWash,
                  products: '',
                  notes: hairNotes.trim() || 'Routine care completed.',
                });
                setHairNotes('');
              }}
              className="space-y-3"
            >
              <input
                type="text"
                value={hairConcerns}
                onChange={(e) => setHairConcerns(e.target.value)}
                placeholder="Concerns (e.g. Hair fall, Dryness, Dandruff)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <div className="flex items-center gap-5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={hairOil} onChange={(e) => setHairOil(e.target.checked)} />
                  <span>Warm Oiling Done</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={hairWash} onChange={(e) => setHairWash(e.target.checked)} />
                  <span>Hair Wash Done</span>
                </label>
              </div>
              <input
                type="text"
                value={hairNotes}
                onChange={(e) => setHairNotes(e.target.value)}
                placeholder="Oil blend, shampoo, or scalp notes..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-medium text-white cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                Save Hair Log
              </button>
            </form>

            <div className="divide-y divide-[var(--maha-border)]">
              {userData.hairLogs.map((log) => (
                <div key={log.id} className="py-3 text-xs space-y-1">
                  <p className="font-semibold text-[var(--maha-text)]">
                    {log.date} · {log.concerns.join(', ')}
                  </p>
                  <p className="text-[var(--maha-text-muted)]">
                    Oiling: {log.oilingDone ? 'Yes' : 'No'} · Wash: {log.washDone ? 'Yes' : 'No'}
                  </p>
                  <p className="text-[var(--maha-text)]">{log.notes}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
