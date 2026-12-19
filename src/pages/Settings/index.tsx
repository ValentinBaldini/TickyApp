import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Download, Loader2, Upload } from 'lucide-react';
import { settingsSchema, type SettingsFormValues } from '../../schemas/settings.schema';
import { saveSettings } from '../../db/database';
import { useDefaultHourlyRate } from '../../hooks/useSettings';
import {
  exportBackup,
  importBackup,
  replaceAllData,
  type BackupData,
} from '../../services/backup.service';
import { formatUsd } from '../../utils/currency';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { useGlobalTimer } from '../../hooks/useGlobalTimer';

export default function SettingsPage() {
  const { rate, dailyTargetHours, loading } = useDefaultHourlyRate();
  const { shortcutEnabled, setShortcutEnabled } = useGlobalTimer();
  const [saved, setSaved] = useState(false);
  const [backupDone, setBackupDone] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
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
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [saved]);

  useEffect(() => {
    if (!backupDone) return;
    const timer = setTimeout(() => setBackupDone(false), 4000);
    return () => clearTimeout(timer);
  }, [backupDone]);

  const handleExport = async () => {
    setBackupError(null);
    try {
      await exportBackup();
    } catch {
      setBackupError('No se pudo exportar el backup. Intentá de nuevo.');
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBackupError(null);
    try {
      const { data } = await importBackup(file);
      setPendingImport(data);
    } catch (error) {
      setBackupError(
        error instanceof Error
          ? error.message
          : 'No se pudo importar el backup.',
      );
    }
  };

  const handleImportConfirm = async () => {
    if (!pendingImport) return;
    try {
      await replaceAllData(pendingImport);
      setPendingImport(null);
      setBackupDone(true);
    } catch {
      setBackupError('No se pudo reemplazar los datos. Intentá de nuevo.');
    }
  };

  const onSubmit = async (values: SettingsFormValues) => {
    try {
      await saveSettings({
        defaultHourlyRate: Number(values.defaultHourlyRate),
        dailyTargetHours: Number(values.dailyTargetHours),
      });
      setSaved(true);
    } catch {
      form.setError('root', {
        message: 'No se pudo guardar la tarifa. Intentá de nuevo.',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando configuración…
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">Configuración</h1>
        <p className="mt-1 text-sm text-slate-500">
          Preferencias globales de la aplicación.
        </p>
      </div>

      <Card className="max-w-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900">
          Tarifa USD/hora por defecto
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Se aplica automáticamente a los registros nuevos que cargues en la
          pantalla de Cargas. Podés modificarla por registro cuando lo necesites.
        </p>
        <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-500">
          {rate > 0
            ? `Tarifa actual: ${formatUsd(rate)}/h. Modificar este valor no cambia los registros ya guardados.`
            : 'Todavía no hay tarifa configurada. Los registros nuevos van a pedirla manualmente.'}
        </p>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex-1">
              <Field
                label="USD/hora"
                error={form.formState.errors.defaultHourlyRate}
              >
                <Input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder="Ej: 4.50"
                  autoFocus
                  {...form.register('defaultHourlyRate')}
                />
              </Field>
            </div>
            <div>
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
          </div>

          <Button type="submit" disabled={form.formState.isSubmitting}>
            Guardar configuración
          </Button>

          {saved ? (
            <p className="text-sm font-medium text-emerald-700">
              Tarifa guardada correctamente.
            </p>
          ) : null}

          {form.formState.errors.root ? (
            <p className="text-sm text-red-600">
              {form.formState.errors.root.message}
            </p>
          ) : null}
        </form>
      </Card>

      <Card className="mt-6 max-w-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900">Atajo del timer</h2>
        <p className="mt-1 text-sm text-slate-500">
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

      <Card className="mt-6 max-w-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900">
          Copias de seguridad
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Exportá un backup JSON con todos tus datos o importá uno para
          reemplazar la información guardada en este navegador.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button onClick={handleExport}>
            <Download className="h-4 w-4" />
            Exportar backup
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Importar backup
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {backupDone ? (
          <p className="mt-3 text-sm font-medium text-emerald-700">
            Backup importado correctamente.
          </p>
        ) : null}
        {backupError ? (
          <p className="mt-3 text-sm text-red-600">{backupError}</p>
        ) : null}
      </Card>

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
