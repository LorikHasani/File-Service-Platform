import React, { useState, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import {
  Upload, FileText, X, Check, ChevronRight, ChevronLeft, Info,
  Cpu, Settings, Wrench, Car, BookmarkPlus, Bookmark, Trash2, AlertTriangle,
} from 'lucide-react';
import { Layout, formatMinutes } from '@/components/Layout';
import { Card, Button, Input, Textarea, Select, Spinner } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useServices, createJob, uploadFile, notifyAdmins, useSavedVehicles, useBusinessHours } from '@/hooks/useSupabase';
import { getOpenStatus } from '@/lib/businessHours';
import { priceFor } from '@/lib/pricing';
import { useVehicleApi } from '@/hooks/useVehicleApi';
import { sendNotification } from '@/lib/notifications';
import { clsx } from 'clsx';
import type { PriceSelection } from '@/pages/Prices';

const readingTools = [
  { value: 'kess_v2', label: 'KESS V2' },
  { value: 'ktag', label: 'KTAG' },
  { value: 'autotuner', label: 'Autotuner' },
  { value: 'cmd_flash', label: 'CMD Flash' },
  { value: 'flex', label: 'Flex' },
  { value: 'trasdata', label: 'Trasdata' },
  { value: 'dimsport', label: 'Dimsport' },
  { value: 'magic_motorsport', label: 'Magic Motorsport' },
  { value: 'bitbox', label: 'BitBox' },
  { value: 'pcmflash', label: 'PCMFlash' },
  { value: 'mpps', label: 'MPPS' },
  { value: 'galletto', label: 'Galletto' },
  { value: 'other', label: 'Other' },
];

const toolTypes = [
  { value: 'master', label: 'Master' },
  { value: 'slave', label: 'Slave' },
];

const readingMethods = [
  { value: 'OBD', label: 'OBD' },
  { value: 'BENCH', label: 'BENCH' },
  { value: 'custom', label: 'Custom' },
];

const gearboxOptions = [
  { value: 'manual', label: 'Manual' },
  { value: 'automatic', label: 'Automatic' },
  { value: 'dsg', label: 'DSG/DCT' },
  { value: 'cvt', label: 'CVT' },
  { value: 'robotic', label: 'Robotic/AMT' },
];

// ─── Offline notice ──────────────────────────────────────────────────────────
// Shown while the portal is outside the admin-configured working hours
// (/admin/schedule). Purely informational — uploading stays enabled, the
// file just waits in the queue until the office reopens.

const OFFLINE_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ServiceOfflineNotice: React.FC = () => {
  const { hours, loading } = useBusinessHours();
  if (loading || hours.length === 0) return null;

  const { open, nextOpening } = getOpenStatus(hours);
  if (open) return null;

  let reopens = '';
  if (nextOpening) {
    const dayLabel =
      nextOpening.daysAhead === 0 ? 'today'
      : nextOpening.daysAhead === 1 ? 'tomorrow'
      : `on ${OFFLINE_DAY_NAMES[nextOpening.dayOfWeek]}`;
    reopens = ` We reopen ${dayLabel} at ${formatMinutes(nextOpening.minutes)}.`;
  }

  return (
    <div className="mb-6 rounded-xl bg-red-500 text-white p-4 flex items-start gap-3 shadow-sm">
      <AlertTriangle size={20} className="flex-shrink-0 mt-0.5" />
      <p className="text-sm font-medium leading-relaxed">
        Our file service is currently offline — you can still upload your file,
        but it will remain in the queue until our office reopens.{reopens}
      </p>
    </div>
  );
};

// ─── Stepper ─────────────────────────────────────────────────────────────────

const StepIndicator: React.FC<{ current: number }> = ({ current }) => {
  const steps = ['Upload File', 'Car Info', 'Services'];
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {steps.map((label, i) => {
        const stepNum = i + 1;
        const done = current > stepNum;
        const active = current === stepNum;
        return (
          <React.Fragment key={i}>
            {i > 0 && (
              <div className={clsx('w-16 h-0.5 mx-1', done ? 'bg-green-500' : 'bg-zinc-300 dark:bg-zinc-700')} />
            )}
            <div className="flex items-center gap-2">
              <div className={clsx(
                'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
                done && 'bg-green-500 text-white',
                active && 'bg-blue-600 text-white',
                !done && !active && 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400'
              )}>
                {done ? <Check size={16} /> : stepNum}
              </div>
              <span className={clsx(
                'text-sm font-medium hidden sm:inline',
                active ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-500'
              )}>
                {label}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ─── Main Page ───────────────────────────────────────────────────────────────

export const NewJobPage: React.FC = () => {
  const navigate = useNavigate();
  // Coming from "Start this job" on the Prices page: start with that selection.
  const preset = (useLocation().state as { priceSelection?: PriceSelection } | null)?.priceSelection;
  const profile = useAuthStore((s) => s.profile);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const { categories, loading: servicesLoading } = useServices();
  const vehicle = useVehicleApi();
  const { vehicles: savedVehicles, save: saveSavedVehicle, remove: removeSavedVehicle } = useSavedVehicles();

  const [step, setStep] = useState(1);
  const [saveVehicleOnSubmit, setSaveVehicleOnSubmit] = useState(false);
  const [savedVehicleNickname, setSavedVehicleNickname] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1
  const [fileType, setFileType] = useState<'ecu' | 'gearbox'>(preset?.fileType ?? 'ecu');
  const [file, setFile] = useState<File | null>(null);

  const handleFileTypeChange = (type: 'ecu' | 'gearbox') => {
    setFileType(type);
    // Reset service selections when switching file type
    setSelectedStage('');
    setSelectedOptions([]);
  };

  // Step 2
  const [isOriginal, setIsOriginal] = useState(true);
  const [vin, setVin] = useState('');
  const [gearbox, setGearbox] = useState('');
  const [readingTool, setReadingTool] = useState('');
  const [toolType, setToolType] = useState('master');
  const [readingMethod, setReadingMethod] = useState('OBD');
  const [customMethod, setCustomMethod] = useState('');

  // Step 3
  const [selectedStage, setSelectedStage] = useState(preset?.stage ?? '');
  const [selectedOptions, setSelectedOptions] = useState<string[]>(preset?.options ?? []);
  const [clientNotes, setClientNotes] = useState('');
  const [professionalDeclaration, setProfessionalDeclaration] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) setFile(acceptedFiles[0]!);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 50 * 1024 * 1024,
    multiple: false,
  });

  // Filter categories by file type, then split: selection_type='single' → stage cards, rest → option grid
  const jobTypeFilter = fileType === 'gearbox' ? 'tcu' : 'ecu';
  const filteredCategories = useMemo(() =>
    categories.filter((c) => {
      const catJobType = (c as any).job_type || 'ecu';
      return catJobType === jobTypeFilter || catJobType === 'all';
    }), [categories, jobTypeFilter]);

  const stageCategories = useMemo(() =>
    filteredCategories.filter((c) => (c as any).selection_type === 'single'), [filteredCategories]);
  const optionCategories = useMemo(() =>
    filteredCategories.filter((c) => (c as any).selection_type !== 'single'), [filteredCategories]);

  const allStageServices = stageCategories.flatMap((c) => c.services);
  const allOptionServices = optionCategories.flatMap((c) => c.services);

  const clientToolType = profile?.tool_type;

  const totalPrice = useMemo(() => {
    let total = 0;
    if (selectedStage) {
      const s = allStageServices.find((x) => x.code === selectedStage);
      if (s) total += priceFor(s, clientToolType);
    }
    for (const code of selectedOptions) {
      const s = allOptionServices.find((x) => x.code === code);
      if (s) total += priceFor(s, clientToolType);
    }
    return total;
  }, [selectedStage, selectedOptions, allStageServices, allOptionServices, clientToolType]);

  const creditBalance = profile?.credit_balance ?? 0;
  const hasEnoughBalance = creditBalance >= totalPrice;

  const vehicleSummary = [
    vehicle.makes.find((m) => m.value === vehicle.selectedMake)?.label,
    vehicle.models.find((m) => m.value === vehicle.selectedModel)?.label,
    vehicle.engines.find((e) => e.value === vehicle.selectedEngine)?.label,
  ].filter(Boolean).join(' · ');

  const toggleOption = (code: string) => {
    setSelectedOptions((prev) => prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]);
  };

  const canGoToStep2 = !!file;
  const canGoToStep3 = !!vehicle.selectedMake && !!vehicle.selectedModel
    && !!vehicle.selectedGeneration && !!vehicle.selectedEngine;

  // ─── Submit ──────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!file) return toast.error('Please upload a file');
    if (!hasEnoughBalance) return toast.error('Insufficient balance');
    if (!selectedStage && selectedOptions.length === 0) return toast.error('Select at least one service');
    if (!professionalDeclaration) return toast.error('Please confirm the professional declaration');

    setIsSubmitting(true);
    let uploadFailed = false;
    try {
      const serviceCodes = [...(selectedStage ? [selectedStage] : []), ...selectedOptions];
      const makeName = vehicle.makes.find((m) => m.value === vehicle.selectedMake)?.label || '';
      const modelName = vehicle.models.find((m) => m.value === vehicle.selectedModel)?.label || '';
      const genName = vehicle.generations.find((g) => g.value === vehicle.selectedGeneration)?.label || '';
      const engineName = vehicle.engines.find((e) => e.value === vehicle.selectedEngine)?.label || '';
      const ecuName = vehicle.ecus.find((e) => e.value === vehicle.selectedEcu)?.label || vehicle.selectedEcu || '';

      const { jobId, error } = await createJob({
        vehicle_brand: makeName,
        vehicle_model: modelName,
        vehicle_year: genName,
        engine_type: engineName,
        ecu_type: ecuName,
        gearbox_type: gearbox,
        vin: vin || undefined,
        client_notes: clientNotes || undefined,
        job_type: fileType === 'gearbox' ? 'tcu' : 'ecu',
      }, serviceCodes);

      if (error) throw error;

      if (jobId) {
        const { supabase } = await import('@/lib/supabase');
        const methodValue = readingMethod === 'custom' ? customMethod : readingMethod;
        await supabase.from('jobs').update({
          file_type: fileType,
          is_original: isOriginal,
          reading_tool: readingTool || null,
          tool_type: toolType,
          car_notes: methodValue || null,
        }).eq('id', jobId);

        let { error: uploadError } = await uploadFile(jobId, file, 'original');
        if (uploadError) {
          // One retry — most failures here are a dropped connection.
          console.error('File upload error, retrying:', uploadError);
          ({ error: uploadError } = await uploadFile(jobId, file, 'original'));
        }
        uploadFailed = !!uploadError;
        if (uploadError) console.error('File upload error:', uploadError);
        sendNotification('new_request', jobId);
        notifyAdmins(
          'New File Request',
          `${profile?.contact_name || 'Client'} submitted a new ${fileType.toUpperCase()} file request for ${makeName} ${modelName}.`,
          'job',
          jobId
        );
      }

      // Save vehicle for next time if requested
      if (saveVehicleOnSubmit) {
        const makeName2 = vehicle.makes.find((m) => m.value === vehicle.selectedMake)?.label || '';
        const modelName2 = vehicle.models.find((m) => m.value === vehicle.selectedModel)?.label || '';
        const genName2 = vehicle.generations.find((g) => g.value === vehicle.selectedGeneration)?.label || '';
        const engineName2 = vehicle.engines.find((e) => e.value === vehicle.selectedEngine)?.label || '';
        const ecuName2 = vehicle.ecus.find((e) => e.value === vehicle.selectedEcu)?.label || vehicle.selectedEcu || '';
        saveSavedVehicle({
          nickname: savedVehicleNickname.trim() || `${makeName2} ${modelName2}`,
          vehicle_brand: makeName2,
          vehicle_model: modelName2,
          vehicle_generation: genName2,
          vehicle_year: genName2,
          engine_type: engineName2,
          ecu_type: ecuName2 || null,
          gearbox_type: gearbox || null,
          vin: vin || null,
        });
      }

      await fetchProfile();
      if (uploadFailed) {
        toast.error(
          'Your request was created, but the file did not upload. Please contact us on WhatsApp or open a support ticket so we can add it.',
          { duration: 15000 }
        );
        navigate(jobId ? `/jobs/${jobId}` : '/jobs');
      } else {
        toast.success('Job submitted successfully!');
        navigate('/jobs');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create job');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!profile) {
    return <Layout title="Upload"><div className="flex justify-center py-20"><Spinner /></div></Layout>;
  }

  return (
    <Layout title="Upload File">
      <div className="max-w-4xl mx-auto">
        <ServiceOfflineNotice />
        <StepIndicator current={step} />

        {/* ═══════════════════ STEP 1: Upload File ═══════════════════ */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 dark:bg-blue-600/20 rounded-lg"><Upload size={20} className="text-blue-500 dark:text-blue-400" /></div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Step 1: Upload Your File</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Select your ECU or Gearbox file</p>
              </div>
            </div>

            {/* File Type */}
            <div>
              <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
                <Car size={16} /> Select File Type
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { id: 'ecu' as const, label: 'ECU File', icon: <Cpu size={36} />, color: 'text-red-500' },
                  { id: 'gearbox' as const, label: 'Gearbox File', icon: <Settings size={36} />, color: 'text-zinc-400' },
                ].map((ft) => (
                  <button
                    key={ft.id}
                    type="button"
                    onClick={() => handleFileTypeChange(ft.id)}
                    className={clsx(
                      'flex flex-col items-center gap-3 p-6 rounded-xl border-2 transition-all',
                      fileType === ft.id
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10'
                        : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/50 hover:border-zinc-300 dark:hover:border-zinc-600'
                    )}
                  >
                    <div className={ft.color}>{ft.icon}</div>
                    <span className="font-semibold text-zinc-900 dark:text-white">{ft.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Upload */}
            <div>
              <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
                <Upload size={16} /> Upload File
              </h3>
              {!file ? (
                <div
                  {...getRootProps()}
                  className={clsx(
                    'border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all',
                    isDragActive ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10' : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500'
                  )}
                >
                  <input {...getInputProps()} />
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Upload size={24} className="text-blue-500 dark:text-blue-400" />
                  </div>
                  <p className="font-semibold text-lg text-zinc-900 dark:text-white">Click to upload or drag and drop</p>
                  <p className="text-sm text-zinc-500 mt-2">All file types allowed except ZIP, RAR, PHP, EXE (max 50MB)</p>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
                  <FileText size={20} className="text-blue-500 dark:text-blue-400" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate text-zinc-900 dark:text-white">{file.name}</p>
                    <p className="text-xs text-zinc-500">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button onClick={() => setFile(null)} className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded"><X size={16} className="text-zinc-400" /></button>
                </div>
              )}
            </div>

            {/* Bottom */}
            <div className="flex items-center justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2 text-sm">
                <Info size={16} className="text-blue-500 dark:text-blue-400" />
                <span className="text-zinc-500 dark:text-zinc-400">Balance:</span>
                <span className="text-blue-500 dark:text-blue-400 font-semibold">€{creditBalance}</span>
              </div>
              <Button onClick={() => setStep(2)} disabled={!canGoToStep2}>
                Next Step <ChevronRight size={16} className="ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* ═══════════════════ STEP 2: Car Info ═══════════════════ */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 dark:bg-blue-600/20 rounded-lg"><Car size={20} className="text-blue-500 dark:text-blue-400" /></div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Step 2: Vehicle Information</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Tell us about your vehicle</p>
              </div>
            </div>

            {/* File bar */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700">
              <FileText size={16} className="text-blue-500 dark:text-blue-400" />
              <span className="text-sm truncate flex-1 text-zinc-700 dark:text-zinc-300">File: {file?.name}</span>
              <span className={clsx('text-xs px-2 py-0.5 rounded font-semibold',
                fileType === 'ecu' ? 'bg-blue-600 text-white' : 'bg-purple-600 text-white')}>
                {fileType.toUpperCase()}
              </span>
            </div>

            {/* Original / Modified */}
            <div>
              <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
                <Info size={16} /> Is this an original file?
              </h3>
              <div className="flex gap-3">
                {[true, false].map((val) => (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => setIsOriginal(val)}
                    className={clsx(
                      'px-4 py-2.5 rounded-lg text-sm font-medium border transition-all',
                      isOriginal === val
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600'
                    )}
                  >
                    <span className={clsx(
                      'inline-block w-2.5 h-2.5 rounded-full mr-2',
                      isOriginal === val ? 'bg-blue-500 dark:bg-blue-400' : 'bg-zinc-300 dark:bg-zinc-600'
                    )} />
                    {val ? 'Yes, Original' : 'No, Modified'}
                  </button>
                ))}
              </div>
            </div>

            {/* Vehicle */}
            <div>
              <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
                <Car size={16} /> Vehicle Details
              </h3>

              {/* Saved Vehicles picker */}
              {savedVehicles.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2 flex items-center gap-1">
                    <Bookmark size={12} /> Load a saved vehicle
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {savedVehicles.map((sv) => (
                      <div key={sv.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            vehicle.loadAll(
                              sv.vehicle_brand,
                              sv.vehicle_model,
                              sv.vehicle_generation || '',
                              sv.engine_type,
                              sv.ecu_type || ''
                            );
                            setVin(sv.vin || '');
                            setGearbox(sv.gearbox_type || '');
                            toast.success(`Loaded "${sv.nickname || sv.vehicle_brand}"`);
                          }}
                          className="text-xs font-medium px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors truncate max-w-[220px]"
                          title={`${sv.vehicle_brand} ${sv.vehicle_model} — ${sv.engine_type}`}
                        >
                          {sv.nickname || `${sv.vehicle_brand} ${sv.vehicle_model}`}
                        </button>
                        <button
                          type="button"
                          title="Remove saved vehicle"
                          className="p-1 text-zinc-400 hover:text-red-500 transition-colors"
                          onClick={() => {
                            removeSavedVehicle(sv.id);
                            toast.success('Saved vehicle removed');
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <Select label="Brand *" placeholder={vehicle.loadingMakes ? 'Loading brands...' : 'Select Brand'}
                  options={vehicle.makes} value={vehicle.selectedMake}
                  onChange={(e) => vehicle.setSelectedMake(e.target.value)} disabled={vehicle.loadingMakes} />
                <Select label="Model *" placeholder={vehicle.selectedMake ? 'Select Model' : 'Select Brand first'}
                  options={vehicle.models} value={vehicle.selectedModel}
                  onChange={(e) => vehicle.setSelectedModel(e.target.value)}
                  disabled={!vehicle.selectedMake || vehicle.loadingModels} />
                <Select label="Version/Generation *" placeholder={vehicle.selectedModel ? 'Select Version' : 'Select Model first'}
                  options={vehicle.generations} value={vehicle.selectedGeneration}
                  onChange={(e) => vehicle.setSelectedGeneration(e.target.value)}
                  disabled={!vehicle.selectedModel || vehicle.loadingGenerations} />
                <Select label="Engine *" placeholder={vehicle.selectedGeneration ? 'Select Engine' : 'Select Version first'}
                  options={vehicle.engines} value={vehicle.selectedEngine}
                  onChange={(e) => vehicle.setSelectedEngine(e.target.value)}
                  disabled={!vehicle.selectedGeneration || vehicle.loadingEngines} />
                <Select label="ECU" placeholder={vehicle.selectedEngine ? 'Select ECU' : 'Select Engine first'}
                  options={vehicle.ecus} value={vehicle.selectedEcu}
                  onChange={(e) => vehicle.setSelectedEcu(e.target.value)}
                  disabled={!vehicle.selectedEngine || vehicle.loadingEcus} />
                <Input label="VIN Number" placeholder="17 character VIN" maxLength={17} value={vin} onChange={(e) => setVin(e.target.value)} />
                <Select label="Gearbox" placeholder="Select Gearbox" options={gearboxOptions} value={gearbox} onChange={(e) => setGearbox(e.target.value)} />
              </div>

              {/* Save vehicle for next time */}
              <div className="mt-4 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveVehicleOnSubmit}
                    onChange={(e) => setSaveVehicleOnSubmit(e.target.checked)}
                    className="rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500"
                  />
                  <BookmarkPlus size={14} className="text-zinc-500" />
                  <span className="text-sm text-zinc-600 dark:text-zinc-300">Save this vehicle for future jobs</span>
                </label>
                {saveVehicleOnSubmit && (
                  <Input
                    placeholder="Nickname (e.g. 'Customer BMW 320d')"
                    value={savedVehicleNickname}
                    onChange={(e) => setSavedVehicleNickname(e.target.value)}
                    className="mt-2"
                  />
                )}
              </div>
            </div>

            {/* Reading Tool */}
            <div>
              <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
                <Wrench size={16} /> Reading Tool
              </h3>
              <div className="space-y-4">
                <Select label="Select Tool *" placeholder="Select Your Tool" options={readingTools} value={readingTool} onChange={(e) => setReadingTool(e.target.value)} />
                <Select label="Tool Type *" options={toolTypes} value={toolType} onChange={(e) => setToolType(e.target.value)} />

                {/* Reading Method */}
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Reading Method *</label>
                  <div className="flex gap-3">
                    {readingMethods.map((method) => (
                      <button
                        key={method.value}
                        type="button"
                        onClick={() => setReadingMethod(method.value)}
                        className={clsx(
                          'px-4 py-2.5 rounded-lg text-sm font-medium border transition-all',
                          readingMethod === method.value
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400'
                            : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600'
                        )}
                      >
                        <span className={clsx(
                          'inline-block w-2.5 h-2.5 rounded-full mr-2',
                          readingMethod === method.value ? 'bg-blue-500 dark:bg-blue-400' : 'bg-zinc-300 dark:bg-zinc-600'
                        )} />
                        {method.label}
                      </button>
                    ))}
                  </div>
                  {readingMethod === 'custom' && (
                    <Input
                      placeholder="Enter your reading method..."
                      value={customMethod}
                      onChange={(e) => setCustomMethod(e.target.value)}
                      className="mt-3"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <Button variant="ghost" onClick={() => setStep(1)}><ChevronLeft size={16} className="mr-1" /> Back</Button>
              <Button onClick={() => setStep(3)} disabled={!canGoToStep3}>Next Step <ChevronRight size={16} className="ml-1" /></Button>
            </div>
          </div>
        )}

        {/* ═══════════════════ STEP 3: Services ═══════════════════ */}
        {step === 3 && (
          <div className="space-y-6">
            {/* Summary bar */}
            <div className="flex items-center gap-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700">
              <div className="p-2 bg-blue-100 dark:bg-blue-600/20 rounded-lg"><Settings size={20} className="text-blue-500 dark:text-blue-400" /></div>
              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-zinc-900 dark:text-white">Select Services</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 truncate">{vehicleSummary || 'Vehicle'}</p>
              </div>
              <span className={clsx('text-xs px-2.5 py-1 rounded font-semibold',
                fileType === 'ecu' ? 'bg-blue-600 text-white' : 'bg-purple-600 text-white')}>
                {fileType === 'ecu' ? 'ECU File' : 'Gearbox File'}
              </span>
              <span className="text-xs px-2.5 py-1 rounded font-semibold bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300">
                {toolType === 'master' ? 'Master Tool' : 'Slave Tool'}
              </span>
            </div>

            {servicesLoading ? (
              <div className="flex justify-center py-12"><Spinner /></div>
            ) : (
              <>
                {/* Tuning Stages — single select */}
                {stageCategories.map((cat) => (
                  <div key={cat.id}>
                    <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center text-[10px] text-white font-bold">+</span>
                      {cat.name}
                      <span className="text-zinc-400 dark:text-zinc-600">(choose one)</span>
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                      {cat.services.map((svc) => {
                        const sel = selectedStage === svc.code;
                        return (
                          <button
                            key={svc.code} type="button"
                            onClick={() => setSelectedStage(sel ? '' : svc.code)}
                            className={clsx(
                              'flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-center',
                              sel ? 'border-green-500 bg-green-50 dark:bg-green-500/10' : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/50 hover:border-zinc-300 dark:hover:border-zinc-600'
                            )}
                          >
                            <Settings size={18} className={sel ? 'text-green-500 dark:text-green-400' : 'text-zinc-400 dark:text-zinc-500'} />
                            <span className="text-xs font-medium leading-tight text-zinc-700 dark:text-zinc-300">{svc.name}</span>
                            <span className={clsx('text-xs font-bold', sel ? 'text-green-600 dark:text-green-400' : 'text-blue-500 dark:text-blue-400')}>
                              +€{priceFor(svc, clientToolType)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {/* Additional Options — multi select */}
                {optionCategories.map((cat) => (
                  <div key={cat.id}>
                    <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center text-[10px] text-white font-bold">+</span>
                      {cat.name}
                      <span className="text-zinc-400 dark:text-zinc-600">({cat.services.length} available)</span>
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                      {cat.services.map((svc) => {
                        const sel = selectedOptions.includes(svc.code);
                        return (
                          <button
                            key={svc.code} type="button"
                            onClick={() => toggleOption(svc.code)}
                            className={clsx(
                              'relative flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-center',
                              sel ? 'border-green-500 bg-green-50 dark:bg-green-500/10' : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/50 hover:border-zinc-300 dark:hover:border-zinc-600'
                            )}
                          >
                            <Settings size={18} className={sel ? 'text-green-500 dark:text-green-400' : 'text-zinc-400 dark:text-zinc-500'} />
                            <span className="text-xs font-medium leading-tight text-zinc-700 dark:text-zinc-300">{svc.name}</span>
                            <span className={clsx('text-xs font-bold', sel ? 'text-green-600 dark:text-green-400' : 'text-blue-500 dark:text-blue-400')}>
                              +€{priceFor(svc, clientToolType)}
                            </span>
                            {svc.description && (
                              <div className="absolute top-2 right-2">
                                <Info size={12} className="text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400 cursor-help" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {filteredCategories.length === 0 && (
                  <Card><div className="text-center py-8 text-zinc-500">No services available yet. Ask the admin to add them.</div></Card>
                )}
              </>
            )}

            {/* Comments */}
            <div>
              <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
                <Info size={16} /> Comments (optional)
              </h3>
              <Textarea
                placeholder="Add any notes or special requests for this job..."
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                rows={3}
              />
            </div>

            {/* Professional Declaration */}
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={professionalDeclaration}
                  onChange={(e) => setProfessionalDeclaration(e.target.checked)}
                  className="mt-1 w-5 h-5 rounded border-zinc-300 dark:border-zinc-600 text-blue-600 focus:ring-blue-500 bg-white dark:bg-zinc-700 flex-shrink-0"
                />
                <span className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  <span className="font-semibold text-zinc-900 dark:text-white">I hereby declare that I'm a professional.</span>
                  {' '}I confirm that I have the necessary expertise and qualifications to request this service, and I take full responsibility for the use of the modified files.
                </span>
              </label>
            </div>

            {/* Summary */}
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 space-y-3">
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Selected services</span>
                <span className="font-semibold text-zinc-900 dark:text-white">{(selectedStage ? 1 : 0) + selectedOptions.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Total cost</span>
                <span className="text-xl font-bold text-blue-500 dark:text-blue-400">€{totalPrice}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500 dark:text-zinc-400">Your balance</span>
                <span className={hasEnoughBalance ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}>€{creditBalance}</span>
              </div>
              {!hasEnoughBalance && <p className="text-xs text-red-500 dark:text-red-400">Insufficient balance. Please top up.</p>}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <Button variant="ghost" onClick={() => setStep(2)}><ChevronLeft size={16} className="mr-1" /> Back</Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || !hasEnoughBalance || (!selectedStage && selectedOptions.length === 0) || !professionalDeclaration}
                size="lg" isLoading={isSubmitting}
              >
                Submit Job (€{totalPrice})
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};
