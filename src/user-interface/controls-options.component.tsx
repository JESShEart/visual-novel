import {useEffect, useState} from 'react';
import {
  Action, ACTION_LABEL, ACTIONS, bindKey, canBind, DEFAULT_BINDINGS, keyLabel, MAX_KEYS, normalizeKey, unbindKey,
} from '../engine/settings/Controls';
import {clickSound} from './audio';
import './controls-options.component.css';
import GameButton from './game-button.component';
import Icon from './icon.component';
import {updateSettings, useSettings} from './settingsStore';

const MODIFIER_NOTE = 'Shortcuts don\'t fire with Ctrl, Alt or Command held, so those stay with your browser.';

/** Ways in that aren't keys to rebind, listed so every control can be found in one place. */
const FIXED: readonly {label: string, keys: readonly string[]}[] = [
  {label: 'Menu, or close a screen', keys: ['Esc']},
  {label: 'Pick a choice', keys: ['1 to 9']},
  {label: 'Next line', keys: ['Click']},
  {label: 'History', keys: ['Scroll up']},
  {label: 'Hide the text', keys: ['Right click']},
];

/**
 * Options > Controls: every keyboard shortcut, each with its keys. A key can be
 * removed, a new one added by pressing it, and an action left with no keys is
 * off. Shortcuts never fire with Ctrl, Alt or Command held, so those
 * combinations stay with the browser.
 */
export default function ControlsOptions() {
  const {controls} = useSettings();
  const [listening, setListening] = useState<Action | undefined>();
  const [notice, setNotice] = useState('');

  // while listening, the next key press is the new key; Esc stops listening, and Tab moves on as usual
  useEffect(() => {
    if (!listening) { return undefined; }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') { setListening(undefined); return; }
      // ahead of everything else, so Esc doesn't also close Options
      e.preventDefault();
      e.stopPropagation();
      setListening(undefined);
      if (e.key === 'Escape') { return; }
      const key = normalizeKey(e.key);
      if (!canBind(key)) { setNotice(`${keyLabel(key)} is kept by the game. Esc, Tab and 1 to 9 can't be rebound.`); return; }
      const {bindings, takenFrom} = bindKey(controls, listening, key);
      updateSettings({controls: bindings});
      clickSound();
      setNotice(takenFrom
        ? `${keyLabel(key)} now does ${ACTION_LABEL[listening]}, and no longer ${ACTION_LABEL[takenFrom]}.`
        : `${keyLabel(key)} now does ${ACTION_LABEL[listening]}.`);
    };
    window.addEventListener('keydown', onKey, {capture: true});
    return () => window.removeEventListener('keydown', onKey, {capture: true});
  }, [listening, controls]);

  return (
    <div className='controls-options'>
      <div className='controls-header'>
        <p className='controls-notice' role='status'>{notice || MODIFIER_NOTE}</p>
        <GameButton
          size='small'
          onClick={() => {
            clickSound();
            setListening(undefined);
            updateSettings({controls: DEFAULT_BINDINGS});
            setNotice('Controls are back to their defaults.');
          }}
        >
          Reset controls
        </GameButton>
      </div>
      <table className='controls-table'>
        <tbody>
          {ACTIONS.map((action) => {
            const keys = controls[action];
            const label = ACTION_LABEL[action];
            return (
              <tr key={action}>
                <th scope='row'>{ACTION_LABEL[action]}</th>
                <td>
                  <span className='controls-keys'>
                    {keys.length === 0 && <span className='controls-off'>Off</span>}
                    {keys.map((key) => (
                      <GameButton
                        key={key}
                        size='small'
                        className='controls-key'
                        aria-label={`Remove ${keyLabel(key)} from ${ACTION_LABEL[action]}`}
                        title='Remove this key'
                        onClick={() => {
                          clickSound();
                          updateSettings({controls: unbindKey(controls, action, key)});
                          setNotice(`${keyLabel(key)} no longer does ${ACTION_LABEL[action]}.`);
                        }}
                      >
                        <kbd>{keyLabel(key)}</kbd><Icon name='close'/>
                      </GameButton>
                    ))}
                    {keys.length < MAX_KEYS && (
                      <GameButton
                        size='small'
                        aria-pressed={listening === action}
                        aria-label={listening === action ? `Press a key for ${label}` : `Add a key for ${label}`}
                        onClick={() => { clickSound(); setNotice(''); setListening(listening === action ? undefined : action); }}
                      >
                        {listening === action ? 'Press a key...' : <><Icon name='add'/> Add</>}
                      </GameButton>
                    )}
                  </span>
                </td>
              </tr>
            );
          })}
          {FIXED.map(({label, keys}) => (
            <tr key={label} className='controls-fixed'>
              <th scope='row'>{label}</th>
              <td><span className='controls-keys'>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
