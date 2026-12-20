import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Clock3, Download, Loader2, Upload } from 'lucide-react';
import { settingsSchema, type SettingsFormValues } from '../../schemas/settings.schema';
import { saveSettings } from '../../db/database';
import { useDefaultHourlyRate } from '../../hooks/useSettings';
import { useTheme, type ThemePreference } from '../../hooks/useTheme';
import {
  exportBackup,
  importBackup,
  replaceAllData,
  type BackupData,
} from '../../services/backup.service';
import { formatHours, formatUsd } from '../../utils/currency';
import { todayISO } from '../../utils/dates';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Toast, type ToastVariant } from '../../components/ui/Toast';
import { useGlobalTimer } from '../../hooks/useGlobalTimer';
import { useTimeEntries } from '../../hooks/useTimeEntries';

type Notice = { variant: ToastVariant; title: string; message: string };

const themeOptions: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Sistema' },
];

export default function SettingsPage() {
  const { rate, dailyTargetHours, loading, error: settingsError } = useDefaultHourlyRate();
  const { shortcutEnabled, setShortcutEnabled, state: timerState } = useGlobalTimer();
  const { entries, loading: entriesLoading } = useTimeEntries();
  const { theme, setTheme } = useTheme();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pendingImport, setPendingImport] = useState<BackupData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { defaultHourlyRate: '', dailyTargetHours: '8' },
  });

  useEffect(() => {
    if (loading) return;
    form.reset({
      defaultHourlyRate: rate > 0 ? String(rate) : '',
      dailyTargetHours: String(dailyTargetHours),
    });
  }, [loading, rate, dailyTargetHours, form]);

  useEffect(() => {
    if (!notice || notice.variant === 'error') return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const today = todayISO();
  const todayHours = useMemo(
    () => entries.reduce((total, entry) => total + (entry.date === today ? entry.hours : 0), 0),
    [entries, today],
  );
  const tickyMessage = timerState.status === 'active'
    ? timerState.session.status === 'running'
      ? 'Ticky está acompañando tu timer en marcha.'
      : 'Tu timer está en pausa; Ticky lo tiene presente.'
    : todayHours >= dailyTargetHours
      ? 'Meta del día cumplida. ¡Buen trabajo!'
      : todayHours === 0
        ? 'Todavía no hay horas hoy. Ticky está listo cuando quieras.'
        : `Llevás ${formatHours(todayHours)} registradas hoy. Seguimos a tu ritmo.`;
  const visibleNotice = notice ?? (settingsError
    ? { variant: 'error' as const, title: 'No se pudieron leer las preferencias', message: settingsError }
    : null);

  const handleExport = async () => {
    setNotice(null);
    try {
      await exportBackup();
      setNotice({ variant: 'success', title: 'Backup exportado', message: 'La copia de seguridad se guardó correctamente.' });
    } catch (error) {
      setNotice({
        variant: 'error',
        title: 'No se pudo exportar',
        message: error instanceof Error ? error.message : 'Intentá de nuevo.',
      });
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setNotice(null);
    try {
      const { data } = await importBackup(file);
      setPendingImport(data);
    } catch (error) {
      setNotice({
        variant: 'error',
        title: 'No se pudo leer el backup',
        message: error instanceof Error ? error.message : 'El archivo no se pudo importar.',
      });
    }
  };

  const handleImportConfirm = async () => {
    if (!pendingImport) return;
    try {
      await replaceAllData(pendingImport);
      setPendingImport(null);
      setNotice({ variant: 'success', title: 'Backup importado', message: 'Los datos se reemplazaron correctamente.' });
    } catch (error) {
      setNotice({
        variant: 'error',
        title: 'No se pudieron reemplazar los datos',
        message: error instanceof Error ? error.message : 'Intentá de nuevo.',
      });
    }
  };

  const onSubmit = async (values: SettingsFormValues) => {
    setNotice(null);
    try {
      await saveSettings({
        defaultHourlyRate: Number(values.defaultHourlyRate),
        dailyTargetHours: Number(values.dailyTargetHours),
      });
      setNotice({ variant: 'success', title: 'Configuración guardada', message: 'La tarifa y la meta diaria se actualizaron.' });
    } catch (error) {
      setNotice({
        variant: 'error',
        title: 'No se pudo guardar',
        message: error instanceof Error ? error.message : 'Intentá de nuevo.',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-ink-muted" role="status">
        <Loader2 aria-hidden="true" className="mr-2 h-5 w-5 animate-spin" />
        Cargando configuración…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl py-6 sm:py-8">
      {visibleNotice ? (
        <div className="fixed right-4 top-4 z-50 w-[min(24rem,calc(100vw-2rem))]">
          <Toast
            variant={visibleNotice.variant}
            title={visibleNotice.title}
            onDismiss={notice ? () => setNotice(null) : undefined}
          >
            {visibleNotice.message}
          </Toast>
        </div>
      ) : null}

      <header className="mb-5">
        <h1 className="text-2xl font-bold text-ink">Configuración</h1>
        <div className="mt-3 flex items-center gap-3 rounded-card border-outline border-stroke bg-surface px-4 py-3 shadow-soft">
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand" aria-hidden="true">
            <Clock3 className="size-6" strokeWidth={2.25} />
            <Check className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-surface text-activity-ink" strokeWidth={3} />
          </span>
          <p className="text-sm text-ink-muted" role="status">
            {entriesLoading || timerState.status === 'loading' ? 'Ticky está revisando la actividad…' : tickyMessage}
          </p>
        </div>
      </header>

      <div className="space-y-4">
        <Card className="p-5">
          <h2 className="font-display text-base font-semibold text-ink">Apariencia</h2>
          <p className="mt-1 text-sm text-ink-muted">Elegí cómo querés ver Ticky.</p>
          <div className="mt-4">
            <Field label="Tema">
              <Select
                value={theme}
                onChange={(event) => setTheme(event.target.value as ThemePreference)}
              >
                {themeOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </Select>
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-semibold text-ink">Tarifa y meta diaria</h2>
          <p className="mt-1 text-sm text-ink-muted">
            La tarifa se aplica a los registros nuevos; cambiarla no modifica los ya guardados.
          </p>
          <p className="mt-3 rounded-control bg-surface-raised px-3 py-2 text-xs text-ink-muted">
            {rate > 0
              ? `Tarifa actual: ${formatUsd(rate)}/h.`
              : 'Todavía no hay tarifa configurada. Los registros nuevos van a pedirla manualmente.'}
          </p>

          <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="USD/hora" error={form.formState.errors.defaultHourlyRate}>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="Ej: 4.50"
                  {...form.register('defaultHourlyRate')}
                />
              </Field>
              <Field label="Meta de horas diarias" error={form.formState.errors.dailyTargetHours}>
                <Input
                  type="number"
                  min="0.25"
                  step="0.25"
                  inputMode="decimal"
                  placeholder="Ej: 8"
                  {...form.register('dailyTargetHours')}
                />
              </Field>
            </div>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : null}
              Guardar configuración
            </Button>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-semibold text-ink">Atajo del timer</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Presioná T para detener el timer activo o iniciar el último ticket elegido. Si todavía no elegiste uno, abre el selector.
          </p>
          <label className="mt-4 flex min-h-11 items-center gap-3 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={shortcutEnabled}
              onChange={(event) => setShortcutEnabled(event.target.checked)}
              className="size-4 accent-brand"
            />
            Activar atajo de teclado T
          </label>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-semibold text-ink">Copias de seguridad</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Exportá un backup JSON con todos tus datos o importá uno para reemplazar la información guardada en este navegador.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleExport}>
              <Download aria-hidden="true" className="size-4" />
              Exportar backup
            </Button>
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload aria-hidden="true" className="size-4" />
              Importar backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Seleccionar archivo de backup JSON"
              onChange={handleFileChange}
            />
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="¿Reemplazar todos los datos?"
        description={
          pendingImport ? (
            <>
              El backup contiene {pendingImport.projects.length} proyectos,{' '}
              {pendingImport.tickets.length} tickets y{' '}
              {pendingImport.timeEntries.length} cargas de horas y{' '}
              {pendingImport.monthlyClosures.length} meses cerrados. Esto
              reemplazará todos los datos actuales y no se puede deshacer.
            </>
          ) : undefined
        }
        confirmLabel="Reemplazar datos"
        danger
        onConfirm={handleImportConfirm}
        onCancel={() => setPendingImport(null)}
      />
    </div>
  );
}
