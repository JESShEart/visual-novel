import {clickSound} from './audio';
import './corner-controls.css';
import FullscreenControl from './fullscreen-control.component';
import GameButton from './game-button.component';
import Icon from './icon.component';
import {updateSettings, useSettings} from './settingsStore';
import {ABOVE_OVERLAY_ATTRIBUTE} from './useModal';

/**
 * Full screen and mute, in that order in the top right corner of every screen,
 * usable above every overlay. Volumes are in Options > Audio.
 */
export default function CornerControls() {
  const {muted} = useSettings().audio;
  return (
    <div className='corner-controls' {...{[ABOVE_OVERLAY_ATTRIBUTE]: ''}}>
      <FullscreenControl/>
      <GameButton
        variant='icon'
        aria-pressed={muted}
        aria-label={muted ? 'Unmute' : 'Mute'}
        title={muted ? 'Unmute' : 'Mute'}
        onClick={() => { updateSettings({audio: {muted: !muted}}); clickSound(); }}
      >
        <Icon name={muted ? 'musicOff' : 'music'}/>
      </GameButton>
    </div>
  );
}
