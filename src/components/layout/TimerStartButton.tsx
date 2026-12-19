import { Play } from 'lucide-react';
import { useGlobalTimer } from '../../hooks/useGlobalTimer';
import { Button } from '../ui/Button';

export function TimerStartButton() {
  const { openStartPicker, busy, shortcutEnabled } = useGlobalTimer();
  return (
    <div className="flex flex-col items-start gap-1.5">
      <Button
        className="min-h-12 px-6 text-base shadow-raised"
        disabled={busy}
        onClick={openStartPicker}
      >
        <Play aria-hidden="true" className="size-5 fill-current" />
        Iniciar timer
      </Button>
      <p className="text-xs text-ink-muted">
        {shortcutEnabled ? <>Atajo: <kbd className="rounded border border-stroke bg-surface px-1.5 py-0.5 font-mono">T</kbd></> : 'Atajo T desactivado en Configuración'}
      </p>
    </div>
  );
}
