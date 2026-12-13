import {clickSound} from './audio';
import './corner-controls.css';
import FullscreenControl from './fullscreen-control.component';
import GameButton from './game-button.component';
import Icon from './icon.component';
import {updateSettings, useSettings} from './settingsStore';
import {ABOVE_OVERLAY_ATTRIBUTE} from './useModal';
import {tip} from './tooltip';

/**
 * Mute all sound, then full screen in the very corner, as on most web players,
 * in the top right of every screen, usable above every overlay, so neither needs a trip to Options.
 * Volumes are in Options > Audio.
 */
export default function CornerControls() {
  const {muted} = useSettings().audio;
  return (
    <div className='corner-controls' {...{[ABOVE_OVERLAY_ATTRIBUTE]: ''}}>
      <GameButton
        variant='icon'
        aria-pressed={muted}
        aria-label='Mute all sound'
        {...tip(muted ? 'Sound is off. Press to turn it on.' : 'Mute all sound')}
        onClick={() => { updateSettings({audio: {muted: !muted}}); clickSound(); }}
      >
        <Icon name={muted ? 'soundOff' : 'sound'}/>
      </GameButton>
      <FullscreenControl/>
    </div>
  );
}
