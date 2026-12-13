import {useSyncExternalStore} from 'react';
import {clickSound} from './audio';
import './corner-controls.css';
import GameButton from './game-button.component';
import Icon from './icon.component';
import {tip} from './tooltip';

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
}

const isFullscreen = () => document.fullscreenElement !== null;

function toggleFullscreen() {
  // a refused request leaves the page as it was, and the button follows fullscreenchange either way
  const request = isFullscreen() ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  request.catch(() => undefined);
}

/**
 * The full screen button, in the very top right corner, right of the mute button. It's
 * left out where the browser has no full screen for a page, such as Safari on iPhone.
 */
export default function FullscreenControl() {
  const fullscreen = useSyncExternalStore(subscribe, isFullscreen);
  if (!document.fullscreenEnabled) { return null; }
  return (
    <GameButton
      variant='icon'
      aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}
      {...tip(fullscreen ? 'Exit full screen' : 'Full screen')}
      onClick={() => { clickSound(); toggleFullscreen(); }}
    >
      <Icon name={fullscreen ? 'exitFullscreen' : 'fullscreen'}/>
    </GameButton>
  );
}
