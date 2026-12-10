import { useEffect, useRef, useState } from 'react';
import { applyTheme, useApp } from '../lib/AppData';
import { MED_KIND_LABEL, RELIEFS, SYMPTOMS, TRIGGERS, UNKNOWN_TRIGGER, type Option } from '../lib/catalog';
import { dayKey } from '../lib/dates';
import { attacksCsv, downloadBlob, makeBackup, parseBackup } from '../lib/exporters';
import { SectionTitle } from '../components/SectionTitle';
import { TopBar } from '../components/TopBar';
import { Icon } from '../components/Icon';
import { useConfirm } from '../components/Confirm';
import type { CustomMed, Settings } from '../lib/types';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

let deferredInstall: InstallPromptEvent | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e as InstallPromptEvent;
});

function TextSetting({ label, value, onSave, placeholder }: { label: string; value: string; onSave: (v: string) => void; placeholder?: string }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <label className="field">
      {label}
      <input type="text" value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && onSave(v.trim())} />
    </label>
  );
}

export function SettingsPage() {
  const { settings, updateSettings, attacks, days, mode, user, signOut, importBackup, toast, deleteAllData, deleteAccount } = useApp();
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const confirm = useConfirm();
  const [canInstall, setCanInstall] = useState(Boolean(deferredInstall));
  const standalone = window.matchMedia('(display-mode: standalone)').matches;

  useEffect(() => {
    const h = () => setCanInstall(true);
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  const exportJson = () => {
    const b = makeBackup(attacks, [...days.values()], settings);
    downloadBlob(new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' }), `copia_migranas_${dayKey(new Date())}.json`);
  };

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const b = parseBackup(await f.text());
      const ok = await confirm({
        title: '¿Importar la copia?',
        message: `Se importarán ${b.attacks.length} episodios y ${b.days.length} días. Los que ya existan se sobrescribirán.`,
        confirmLabel: 'Importar',
      });
      if (!ok) return;
      await importBackup(b);
      toast('Copia importada ✓');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo leer el archivo.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="stack">
      <TopBar title="Ajustes" />

      <section className="card stack">
        <SectionTitle emoji="👤" tone="lavender" title="Mis datos" />
        <TextSetting label="Nombre (aparece en el informe)" value={settings.patientName} onSave={(v) => updateSettings({ patientName: v })} />
        <TextSetting label="Año de nacimiento" value={settings.birthYear ?? ''} onSave={(v) => updateSettings({ birthYear: v })} placeholder="Opcional" />
        <TextSetting label="Médico/a o neurólogo/a" value={settings.doctorName ?? ''} onSave={(v) => updateSettings({ doctorName: v })} placeholder="Opcional" />
        <TextSetting
          label="Correo del médico (para enviarle el informe)"
          value={settings.doctorEmail ?? ''}
          onSave={(v) => updateSettings({ doctorEmail: v.trim() })}
          placeholder="Opcional"
        />
      </section>

      <MedsEditor />

      <section className="card stack">
        <SectionTitle emoji="🎨" tone="peach" title="Preferencias" />
        <div className="stack" style={{ gap: 6 }}>
          <span className="small muted">Apariencia</span>
          <div className="seg no-check" role="group" aria-label="Apariencia">
            <button aria-pressed={(settings.theme ?? 'light') === 'light'} onClick={() => (applyTheme('light'), updateSettings({ theme: 'light' }))}>
              ☀️ Claro
            </button>
            <button aria-pressed={settings.theme === 'dark'} onClick={() => (applyTheme('dark'), updateSettings({ theme: 'dark' }))}>
              🌙 Oscuro
            </button>
          </div>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <span className="small muted">Tamaño de la letra</span>
          <div className="seg no-check period-seg" role="group" aria-label="Tamaño de la letra">
            {([1, 1.15, 1.3] as Settings['fontScale'][]).map((f, i) => (
              <button key={f} aria-pressed={settings.fontScale === f} onClick={() => updateSettings({ fontScale: f })} style={{ fontSize: `${0.9 + i * 0.15}rem` }}>
                {['Normal', 'Grande', 'Muy grande'][i]}
              </button>
            ))}
          </div>
        </div>
        <label className="switch">
          <input type="checkbox" checked={settings.weatherEnabled} onChange={(e) => updateSettings({ weatherEnabled: e.target.checked })} />
          Guardar el tiempo (presión, temperatura) en cada episodio
        </label>
        {settings.weatherEnabled && (
          <p className="small muted">Usa tu ubicación aproximada solo para consultar el tiempo (Open-Meteo); la ubicación no se guarda.</p>
        )}
      </section>

      <ListEditor title="Desencadenantes" listKey="trigger" defaults={TRIGGERS.filter((o) => o.id !== UNKNOWN_TRIGGER)} custom={settings.customTriggers} field="customTriggers" />
      <ListEditor title="Síntomas" listKey="symptom" defaults={SYMPTOMS} custom={settings.customSymptoms} field="customSymptoms" />
      <ListEditor title="Qué ayuda" listKey="relief" defaults={RELIEFS} custom={settings.customReliefs} field="customReliefs" />

      <section className="card stack">
        <SectionTitle emoji="☁️" tone="sky" title="Copia de seguridad" />
        <p className="small muted">
          {mode === 'cloud'
            ? 'Tus datos ya se guardan en la nube automáticamente. Puedes descargar además una copia en un archivo.'
            : 'En modo de prueba los datos solo están en este dispositivo: descarga una copia de vez en cuando.'}
        </p>
        <button className="btn tonal block" onClick={exportJson}>
          <Icon name="download" /> Descargar copia (archivo .json)
        </button>
        <button className="btn block" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" /> Importar copia
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        <button className="btn block" onClick={() => downloadBlob(attacksCsv(attacks), `migranas_todo_${dayKey(new Date())}.csv`)}>
          <Icon name="table" /> Exportar todo a Excel (CSV)
        </button>
      </section>

      {!standalone && (
        <section className="card stack">
          <SectionTitle emoji="📲" tone="mint" title="Instalar en el móvil" />
          {canInstall ? (
            <button
              className="btn primary block"
              onClick={async () => {
                await deferredInstall?.prompt();
                deferredInstall = null;
                setCanInstall(false);
              }}
            >
              <Icon name="download" /> Instalar la app
            </button>
          ) : (
            <p className="small">
              En Chrome (Android): toca el menú <b>⋮</b> y elige <b>«Instalar aplicación»</b> o <b>«Añadir a pantalla de inicio»</b>.
              Aparecerá con su icono como cualquier otra app.
            </p>
          )}
        </section>
      )}

      <section className="card stack">
        <SectionTitle emoji="🔐" tone="butter" title="Cuenta" />
        {mode === 'cloud' ? (
          <>
            <p className="small">
              Conectada como <b>{user?.email}</b>. Los datos se sincronizan entre todos los dispositivos donde entres con esta cuenta, y se
              guardan aunque no haya conexión.
            </p>
            <button
              className="btn danger block"
              onClick={async () =>
                (await confirm({ title: '¿Cerrar sesión?', message: 'Tus datos siguen guardados en la nube.', confirmLabel: 'Cerrar sesión' })) &&
                signOut()
              }
            >
              <Icon name="logout" />
              Cerrar sesión
            </button>
          </>
        ) : (
          <p className="small">Modo de prueba (sin Firebase): datos solo en este dispositivo.</p>
        )}
      </section>

      <section className="card stack danger-zone">
        <SectionTitle emoji="🗑️" tone="rose" title="Borrar datos" subtitle="No se puede deshacer. Si quieres conservarlos, descarga antes una copia de seguridad." />
        <button
          className="btn danger block"
          disabled={deleting}
          onClick={async () => {
            const n = attacks.length;
            if (
              !(await confirm({
                title: '¿Borrar todos tus datos?',
                message: `Se borrarán ${n} ${n === 1 ? 'episodio' : 'episodios'}, los días apuntados, los medicamentos y los ajustes. La cuenta seguirá abierta y podrás empezar de cero.`,
                confirmLabel: 'Sí, borrar',
                danger: true,
              }))
            )
              return;
            if (!(await confirm({ title: '¿Seguro?', message: 'Esta acción no se puede deshacer.', confirmLabel: 'Borrar definitivamente', danger: true })))
              return;
            setDeleting(true);
            try {
              await deleteAllData();
              toast('Datos borrados');
            } catch (e) {
              console.error(e);
              toast('No se pudieron borrar los datos. Comprueba la conexión e inténtalo de nuevo.');
            } finally {
              setDeleting(false);
            }
          }}
        >
          <Icon name="del" /> {deleting ? 'Borrando…' : 'Borrar todos mis datos'}
        </button>
        {mode === 'cloud' && (
          <button
            className="btn danger block"
            disabled={deleting}
            onClick={async () => {
              if (
                !(await confirm({
                  title: '¿Eliminar tu cuenta?',
                  message: `Se borrarán todos tus datos y la cuenta de ${user?.email ?? 'Google'} dejará de estar registrada en esta app. Tu cuenta de Google no se toca. Puede que Google te pida volver a elegir la cuenta para confirmarlo.`,
                  confirmLabel: 'Eliminar cuenta',
                  danger: true,
                }))
              )
                return;
              if (!(await confirm({ title: '¿Seguro?', message: 'Esta acción no se puede deshacer.', confirmLabel: 'Eliminar definitivamente', danger: true })))
                return;
              setDeleting(true);
              try {
                await deleteAccount();
                toast('Cuenta eliminada');
              } catch (e) {
                console.error(e);
                toast('No se pudo eliminar la cuenta. Tus datos ya se borraron; vuelve a intentarlo o cierra sesión.');
              } finally {
                setDeleting(false);
              }
            }}
          >
            <Icon name="logout" /> Eliminar mi cuenta
          </button>
        )}
      </section>
      <p className="center small muted">Diario de Migrañas · v1.0 · Esta app no sustituye el consejo médico.</p>
    </div>
  );
}

function MedsEditor() {
  const { settings, updateSettings } = useApp();
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [kind, setKind] = useState<CustomMed['kind']>('triptan');
  const [startedOn, setStartedOn] = useState('');

  const add = () => {
    const n = name.trim();
    if (!n) return;
    updateSettings({ meds: [...settings.meds.filter((m) => m.name.toLowerCase() !== n.toLowerCase()), { name: n, dose: dose.trim() || undefined, kind, startedOn: kind === 'preventive' && startedOn ? startedOn : undefined }] });
    setName('');
    setDose('');
    setStartedOn('');
  };

  return (
    <section className="card stack">
      <SectionTitle emoji="💊" tone="rose" title="Mis medicamentos" />
      <p className="small muted">
        Los que tomas habitualmente aparecerán los primeros al registrar. Indica también el tratamiento preventivo (si tienes) para que salga en
        el informe.
      </p>
      {settings.meds.map((m) => (
        <div key={m.name} className="row" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
          <div style={{ flex: 1 }}>
            <b>{m.name}</b> {m.dose && <span className="muted">{m.dose}</span>}
            <div className="small muted">{MED_KIND_LABEL[m.kind]}</div>
            {m.kind === 'preventive' && (
              <label className="field small" style={{ marginTop: 6 }}>
                <span className="hint">Empecé a tomarlo el</span>
                <input
                  type="date"
                  value={m.startedOn ?? ''}
                  max={dayKey(new Date())}
                  onChange={(e) =>
                    updateSettings({ meds: settings.meds.map((x) => (x.name === m.name ? { ...x, startedOn: e.target.value || undefined } : x)) })
                  }
                />
              </label>
            )}
          </div>
          <button className="btn ghost" onClick={() => updateSettings({ meds: settings.meds.filter((x) => x.name !== m.name) })}>
            Quitar
          </button>
        </div>
      ))}
      <div className="stack" style={{ gap: 8 }}>
        <input type="text" placeholder="Nombre (p. ej. Sumatriptán)" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="row">
          <input type="text" placeholder="Dosis (p. ej. 50 mg)" value={dose} onChange={(e) => setDose(e.target.value)} />
          <select value={kind} onChange={(e) => setKind(e.target.value as CustomMed['kind'])}>
            {Object.entries(MED_KIND_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>
        {kind === 'preventive' && (
          <label className="field">
            <span className="hint">¿Cuándo empezaste a tomarlo? (para ver si funciona)</span>
            <input type="date" value={startedOn} max={dayKey(new Date())} onChange={(e) => setStartedOn(e.target.value)} />
          </label>
        )}
        <button className="btn tonal block" onClick={add} disabled={!name.trim()}>
          <Icon name="add" /> Añadir medicamento
        </button>
      </div>
    </section>
  );
}

function ListEditor({
  title,
  listKey,
  defaults,
  custom,
  field,
}: {
  title: string;
  listKey: string;
  defaults: Option[];
  custom: string[];
  field: 'customTriggers' | 'customSymptoms' | 'customReliefs';
}) {
  const { settings, updateSettings } = useApp();
  const confirm = useConfirm();
  const hidden = new Set(settings.hidden);
  const toggle = (id: string) => {
    const k = `${listKey}:${id}`;
    updateSettings({ hidden: hidden.has(k) ? settings.hidden.filter((x) => x !== k) : [...settings.hidden, k] });
  };
  return (
    <details className="card">
      <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '1.05rem' }}>Personalizar: {title}</summary>
      <p className="small muted" style={{ margin: '8px 0' }}>
        Desmarca las opciones que no uses para que no aparezcan. Las tuyas se añaden con «Otro…» al registrar.
      </p>
      <div className="chips">
        {defaults.map((o) => (
          <button key={o.id} className="chip" aria-pressed={!hidden.has(`${listKey}:${o.id}`)} onClick={() => toggle(o.id)}>
            {o.icon} {o.label}
          </button>
        ))}
        {custom.map((c) => (
          <button key={c} className="chip" aria-pressed onClick={async () =>
              (await confirm({ title: `¿Quitar «${c}»?`, message: 'Dejará de aparecer en la lista. Los episodios donde ya lo marcaste no cambian.', confirmLabel: 'Quitar' })) &&
              updateSettings({ [field]: custom.filter((x) => x !== c) })
            }>
            {c} <span className="x">✕</span>
          </button>
        ))}
      </div>
    </details>
  );
}
