import {ChangeEvent, ReactNode, useId, useRef, useState} from 'react';
import {
  AUTO_DELAY_RANGE, BOX_OPACITY_RANGE, charactersPerSecond, MOTION_SETTINGS, SystemOrBoolean, TEXT_SIZES, TextSize, THEMES, ThemeSetting,
} from '../engine/settings/Settings';
import {clickSound, SOUNDS} from './audio';
import ConfirmDialog from './confirm-dialog.component';
import ControlsOptions from './controls-options.component';
import {CREDITS} from './credits';
import GameButton from './game-button.component';
import {GAME_TITLE} from './gameInfo';
import Icon from './icon.component';
import './modal.css';
import './options.component.css';
import {exportSaves, importSaves} from './saveStore';
import {forgetSeen} from './seenLines';
import {resetSettings, updateSettings, useSettings} from './settingsStore';
import {clearAll} from './storage';
import TextBox from './text-box.component';
import {useModal} from './useModal';
import {GAME_VERSION} from './version';
import {tip} from './tooltip';

const SECTIONS = ['Audio', 'Text', 'Controls', 'Display', 'Accessibility', 'Data', 'About'] as const;
type Section = typeof SECTIONS[number];

const THEME_LABEL: {readonly [t in ThemeSetting]: string} = {system: 'System', light: 'Light', dark: 'Dark'};
const MOTION_LABEL: {readonly [m in SystemOrBoolean]: string} = {system: 'System', on: 'Reduce', off: 'Full'};
const SIZE_LABEL: {readonly [s in TextSize]: string} = {'small': 'Small', 'medium': 'Medium', 'large': 'Large', 'x-large': 'Extra large'};

function Row({label, hint, children}: {label: string, hint?: string, children: ReactNode}) {
  return (
    <div className='options-row'>
      <div className='options-label'>
        <div>{label}</div>
        {hint && <div className='options-hint'>{hint}</div>}
      </div>
      <div className='options-control'>{children}</div>
    </div>
  );
}

function Slider(
  {label, value, min = 0, max = 1, step = 0.05, format, onChange}:
  {label: string, value: number, min?: number, max?: number, step?: number, format: (v: number) => string, onChange: (v: number) => void},
) {
  return (
    <span className='options-slider'>
      <input
        type='range'
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output>{format(value)}</output>
    </span>
  );
}

function Choices<T extends string>(
  {label, options, value, names, onChange}:
  {label: string, options: readonly T[], value: T, names: {readonly [k in T]: string}, onChange: (v: T) => void},
) {
  return (
    <span className='options-choices' role='group' aria-label={label}>
      {options.map((option) => (
        <GameButton
          key={option}
          variant='toggle'
          size='small'
          pressed={value === option}
          onClick={() => { clickSound(); onChange(option); }}
        >
          {names[option]}
        </GameButton>
      ))}
    </span>
  );
}

/** A setting that is simply on or off: a checkbox, with the whole row to click. Checked means the label is true. */
function CheckboxRow({label, hint, checked, onChange}: {label: string, hint?: string, checked: boolean, onChange: (v: boolean) => void}) {
  const id = useId();
  return (
    <label className='options-row options-checkbox-row'>
      <div className='options-label'>
        <div id={`${id}-label`}>{label}</div>
        {hint && <div id={`${id}-hint`} className='options-hint'>{hint}</div>}
      </div>
      <div className='options-control'>
        <input
          type='checkbox'
          className='options-checkbox'
          checked={checked}
          aria-labelledby={`${id}-label`}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(e) => { clickSound(); onChange(e.target.checked); }}
        />
      </div>
    </label>
  );
}

const percent = (v: number) => `${Math.round(v * 100)}%`;
const SAMPLE_LINE = {speaker: 'Mara', text: 'This is how the story\'s text will look, at this size and speed.'};

function TextPreview({speed}: {speed: number}) {
  const [run, setRun] = useState(0);
  const [complete, setComplete] = useState(false);
  return (
    <div className='options-preview' aria-hidden>
      <TextBox key={run} line={SAMPLE_LINE} speed={speed} complete={complete} onComplete={() => setComplete(true)} announce={false}/>
      <GameButton size='small' className='options-preview-replay' tabIndex={-1} onClick={() => { setComplete(false); setRun(run + 1); }}>
        Replay
      </GameButton>
    </div>
  );
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

type Pending = 'reset' | 'forget' | 'delete-all' | {message: string};

/**
 * Options: audio, text, display, accessibility, save data and an About page
 * with the credits and version. Every change applies and saves at once.
 */
export default function Options({onClose}: {onClose: () => void}) {
  const ref = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [section, setSection] = useState<Section>('Audio');
  const [pending, setPending] = useState<Pending | undefined>();
  const settings = useSettings();
  const {audio, text, display, accessibility} = settings;
  useModal(ref, {onClose: pending ? undefined : onClose});

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) { return; }
    const count = importSaves(await chosen.text());
    const message = count === undefined
      ? 'That file isn\'t a save export from this game.'
      : `Imported ${count} save${count === 1 ? '' : 's'}.`;
    setPending({message});
  };

  return (
    <div ref={ref} className='modal-screen options' role='dialog' aria-modal aria-label='Options'>
      <div className='modal-screen-header'>
        <GameButton variant='icon' aria-label='Close' {...tip('Close')} onClick={() => { clickSound(); onClose(); }}>
          <Icon name='back'/>
        </GameButton>
        <h2>Options</h2>
      </div>
      <div className='modal-screen-body options-body'>
        <nav className='options-sections' aria-label='Sections'>
          {SECTIONS.map((s) => (
            <GameButton key={s} variant='toggle' pressed={section === s} onClick={() => { clickSound(); setSection(s); }}>{s}</GameButton>
          ))}
        </nav>
        <section className='options-panel' aria-label={section}>
          {section === 'Audio' && (
            <>
              <Row label='Master volume'>
                <Slider
                  label='Master volume'
                  value={audio.master}
                  format={percent}
                  onChange={(master) => updateSettings({audio: {master}})}
                />
              </Row>
              <Row label='Music'>
                <Slider label='Music volume' value={audio.music} format={percent} onChange={(music) => updateSettings({audio: {music}})}/>
              </Row>
              <Row label='Sound effects'>
                <Slider
                  label='Sound effects volume'
                  value={audio.sfx}
                  format={percent}
                  onChange={(sfx) => updateSettings({audio: {sfx}})}
                />
                <GameButton size='small' onClick={() => SOUNDS.chime()}>Test</GameButton>
              </Row>
              <Row label='Voices' hint='For voice acting, when the story has it.'>
                <Slider label='Voice volume' value={audio.voice} format={percent} onChange={(voice) => updateSettings({audio: {voice}})}/>
              </Row>
              <CheckboxRow
                label='Mute all sound'
                hint='The speaker button in the top right corner does the same.'
                checked={audio.muted}
                onChange={(muted) => updateSettings({audio: {muted}})}
              />
            </>
          )}
          {section === 'Text' && (
            <>
              <Row label='Text speed' hint='All the way right shows each line at once.'>
                <Slider
                  label='Text speed'
                  value={text.speed}
                  format={(v) => (v >= 1 ? 'Instant' : percent(v))}
                  onChange={(speed) => updateSettings({text: {speed}})}
                />
              </Row>
              <Row label='Auto delay' hint='How long Auto waits after a line before the next.'>
                <Slider
                  label='Auto delay'
                  value={text.autoDelay}
                  min={AUTO_DELAY_RANGE.min}
                  max={AUTO_DELAY_RANGE.max}
                  step={0.25}
                  format={(v) => `${v.toFixed(2).replace(/0$/, '')}s`}
                  onChange={(autoDelay) => updateSettings({text: {autoDelay}})}
                />
              </Row>
              <Row label='Skip' hint='Skip can stop at lines you haven&apos;t read yet.'>
                <Choices
                  label='Skip'
                  options={['read', 'all'] as const}
                  value={text.skipReadOnly ? 'read' : 'all'}
                  names={{read: 'Read text only', all: 'Everything'}}
                  onChange={(v) => updateSettings({text: {skipReadOnly: v === 'read'}})}
                />
              </Row>
              <Row label='Text size'>
                <Choices
                  label='Text size'
                  options={TEXT_SIZES}
                  value={text.size}
                  names={SIZE_LABEL}
                  onChange={(size) => updateSettings({text: {size}})}
                />
              </Row>
              <Row label='Text box opacity'>
                <Slider
                  label='Text box opacity'
                  value={text.boxOpacity}
                  min={BOX_OPACITY_RANGE.min}
                  max={BOX_OPACITY_RANGE.max}
                  format={percent}
                  onChange={(boxOpacity) => updateSettings({text: {boxOpacity}})}
                />
              </Row>
              <TextPreview speed={charactersPerSecond(text.speed)}/>
            </>
          )}
          {section === 'Controls' && <ControlsOptions/>}
          {section === 'Display' && (
            <>
              <Row label='Theme' hint='System follows your device&apos;s light or dark setting.'>
                <Choices
                  label='Theme'
                  options={THEMES}
                  value={display.theme}
                  names={THEME_LABEL}
                  onChange={(theme) => updateSettings({display: {theme}})}
                />
              </Row>
            </>
          )}
          {section === 'Accessibility' && (
            <>
              <Row label='Motion' hint='Reduce cuts fades and slides. System follows your device.'>
                <Choices
                  label='Motion'
                  options={MOTION_SETTINGS}
                  value={accessibility.reduceMotion}
                  names={MOTION_LABEL}
                  onChange={(reduceMotion) => updateSettings({accessibility: {reduceMotion}})}
                />
              </Row>
              <CheckboxRow
                label='High contrast'
                hint='Solid panels, plain colours and stronger edges.'
                checked={accessibility.highContrast}
                onChange={(highContrast) => updateSettings({accessibility: {highContrast}})}
              />
              <CheckboxRow
                label='Readable text'
                hint='More space between letters, words and lines.'
                checked={accessibility.readableText}
                onChange={(readableText) => updateSettings({accessibility: {readableText}})}
              />
              <CheckboxRow
                label='Screen reader announcements'
                hint='Reads each new line aloud through your screen reader.'
                checked={accessibility.announceLines}
                onChange={(announceLines) => updateSettings({accessibility: {announceLines}})}
              />
            </>
          )}
          {section === 'Data' && (
            <>
              <Row label='Back up saves' hint='Download every save as a file, to keep or move to another browser.'>
                <GameButton
                  size='small'
                  onClick={() => { clickSound(); download('visual-novel-saves.json', exportSaves()); }}
                >
                  Export saves
                </GameButton>
                <GameButton size='small' onClick={() => { clickSound(); file.current?.click(); }}>Import saves</GameButton>
                <input ref={file} type='file' accept='application/json,.json' hidden onChange={(e) => void onImport(e)}/>
              </Row>
              <Row label='Read lines' hint='Forget which lines you&apos;ve read, so Skip stops at them again.'>
                <GameButton size='small' onClick={() => { clickSound(); setPending('forget'); }}>Forget read lines</GameButton>
              </Row>
              <Row label='Options'>
                <GameButton size='small' onClick={() => { clickSound(); setPending('reset'); }}>Reset to defaults</GameButton>
              </Row>
              <Row label='Everything' hint='Every save, option and read line on this device.'>
                <GameButton size='small' onClick={() => { clickSound(); setPending('delete-all'); }}>Delete all data</GameButton>
              </Row>
            </>
          )}
          {section === 'About' && (
            <div className='options-about'>
              <h3>{GAME_TITLE}</h3>
              <p className='options-hint'>Version {GAME_VERSION}</p>
              <dl>
                {CREDITS.map((credit) => (
                  <div key={credit.role}>
                    <dt>{credit.role}</dt>
                    {credit.names.map((name) => <dd key={name}>{name}</dd>)}
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      </div>
      {pending === 'reset' && (
        <ConfirmDialog
          title='Reset options?'
          message='Every option goes back to its default. Saves are kept.'
          confirmLabel='Reset'
          onConfirm={() => { resetSettings(); setPending(undefined); }}
          onCancel={() => setPending(undefined)}
        />
      )}
      {pending === 'forget' && (
        <ConfirmDialog
          title='Forget read lines?'
          message='Skip will treat every line as new again.'
          confirmLabel='Forget'
          onConfirm={() => { forgetSeen(); setPending(undefined); }}
          onCancel={() => setPending(undefined)}
        />
      )}
      {pending === 'delete-all' && (
        <ConfirmDialog
          title='Delete all data?'
          message='Every save, option and read line on this device will be gone for good. Export your saves first to keep them.'
          confirmLabel='Yes, delete everything'
          danger
          onConfirm={() => { clearAll(); window.location.reload(); }}
          onCancel={() => setPending(undefined)}
        />
      )}
      {typeof pending === 'object' && (
        <ConfirmDialog
          title='Import saves'
          message={pending.message}
          confirmLabel='OK'
          onConfirm={() => setPending(undefined)}
          onCancel={() => setPending(undefined)}
        />
      )}
    </div>
  );
}
