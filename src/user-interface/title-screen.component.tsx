import {useSyncExternalStore} from 'react';
import {assetUrl} from './assets';
import {clickSound} from './audio';
import GameButton from './game-button.component';
import {GAME_TITLE} from './gameInfo';
import Icon from './icon.component';
import {installGame, updateGame, usePwa} from './pwa';
import './title-screen.component.css';
import {GAME_VERSION} from './version';
import {tip} from './tooltip';

export type TitleAction = 'continue' | 'new' | 'load' | 'options' | 'extras';

interface IProps {
  /** Shows Continue and Load. Both stay hidden until there is a save. */
  hasSaves: boolean;
  onPick: (action: TitleAction) => void;
}

const STANDALONE_QUERY = '(display-mode: standalone)';

/** Whether the game runs as an installed app, the only place Quit can close its window. */
function useInstalled(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia?.(STANDALONE_QUERY);
      list?.addEventListener('change', onChange);
      return () => list?.removeEventListener('change', onChange);
    },
    () => window.matchMedia?.(STANDALONE_QUERY).matches ?? false,
  );
}

/**
 * The first screen: the title over its art, and the menu in the usual order for
 * the genre: Continue, New Story, Load, Options, Extras, and Quit in the installed app.
 * The first button is the gold one: Continue once there is a save, else New Story.
 */
export default function TitleScreen({hasSaves, onPick}: IProps) {
  const {canInstall, canUpdate} = usePwa();
  const installed = useInstalled();
  const background = assetUrl('backgrounds', 'title');
  const pick = (action: TitleAction) => () => { clickSound(); onPick(action); };

  return (
    <div className='title-screen'>
      {background && <img className='title-screen-art' src={background} alt='' draggable={false}/>}
      <div className='title-screen-side'>
        {/* placeholder for the title logo image */}
        <h1 className='title-screen-logo'>{GAME_TITLE}</h1>
        <nav className='title-screen-menu' aria-label='Main menu'>
          {hasSaves && <GameButton variant='primary' size='large' onClick={pick('continue')}>Continue</GameButton>}
          <GameButton variant={hasSaves ? 'standard' : 'primary'} size='large' onClick={pick('new')}>New Story</GameButton>
          {hasSaves && <GameButton size='large' onClick={pick('load')}>Load</GameButton>}
          <GameButton size='large' onClick={pick('options')}>Options</GameButton>
          <GameButton size='large' onClick={pick('extras')}>Extras</GameButton>
          {installed && <GameButton size='large' onClick={() => { clickSound(); window.close(); }}>Quit</GameButton>}
        </nav>
      </div>
      <div className='title-screen-corner'>
        {canUpdate && (
          <GameButton
            size='small'
            {...tip('A new version is ready. Your saves carry over.')}
            onClick={() => { clickSound(); updateGame(); }}
          >
            <Icon name='update'/> Update
          </GameButton>
        )}
        {/* only while the browser offers it; it hides once the game is installed */}
        {canInstall && (
          <GameButton
            size='small'
            {...tip('Add the game to this device as an app, to play offline.')}
            onClick={() => { clickSound(); void installGame(); }}
          >
            <Icon name='install'/> Install
          </GameButton>
        )}
        <p className='title-screen-version'>v{GAME_VERSION}</p>
      </div>
    </div>
  );
}
