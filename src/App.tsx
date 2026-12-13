import {useCallback, useState} from 'react';
import './App.css';
import {ISave} from './engine/save/SaveFormat';
import {useMusic} from './user-interface/audio';
import ConfirmDialog from './user-interface/confirm-dialog.component';
import CornerControls from './user-interface/corner-controls.component';
import ErrorBoundary from './user-interface/error-boundary.component';
import Extras from './user-interface/extras.component';
import './user-interface/focus-ring.css';
import Game, {GameStart} from './user-interface/game.component';
import GameStage from './user-interface/game-stage.component';
import Options from './user-interface/options.component';
import {usePreferences} from './user-interface/preferences';
import SaveLoad from './user-interface/save-load.component';
import {latestSave, useSavesVersion} from './user-interface/saveStore';
import TitleScreen, {TitleAction} from './user-interface/title-screen.component';
import TooltipLayer from './user-interface/tooltip.component';

type Screen =
  | {readonly kind: 'title', readonly overlay?: 'load' | 'options' | 'extras'}
  /** id changes with every start or load, so the game starts fresh. */
  | {readonly kind: 'game', readonly start: GameStart, readonly id: number};

function Title({overlay, onOverlay, onStart}: {
  overlay?: 'load' | 'options' | 'extras',
  onOverlay: (overlay?: 'load' | 'options' | 'extras') => void,
  onStart: (start: GameStart) => void,
}) {
  useSavesVersion();
  const latest = latestSave();
  useMusic('menu');
  const pick = (action: TitleAction) => {
    if (action === 'continue' && latest) { onStart({kind: 'load', save: latest.save}); } else if (action === 'new') {
      onStart({kind: 'new'});
    } else if (action === 'load' || action === 'options' || action === 'extras') { onOverlay(action); }
  };
  return (
    <>
      <TitleScreen hasSaves={!!latest} onPick={pick}/>
      {overlay === 'load' && <SaveLoad mode='load' onLoad={(save) => onStart({kind: 'load', save})} onClose={() => onOverlay()}/>}
      {overlay === 'options' && <Options onClose={() => onOverlay()}/>}
      {overlay === 'extras' && <Extras onClose={() => onOverlay()}/>}
    </>
  );
}

function Screens() {
  const [screen, setScreen] = useState<Screen>({kind: 'title'});
  const [failure, setFailure] = useState<string | undefined>();
  const start = useCallback((s: GameStart) => {
    setScreen((old) => ({kind: 'game', start: s, id: (old.kind === 'game' ? old.id : 0) + 1}));
  }, []);
  const toTitle = useCallback(() => setScreen({kind: 'title'}), []);
  const loadFailed = useCallback((message: string) => { setFailure(message); setScreen({kind: 'title'}); }, []);

  return (
    <ErrorBoundary onReset={toTitle}>
      {screen.kind === 'title'
        ? <Title overlay={screen.overlay} onOverlay={(overlay) => setScreen({kind: 'title', overlay})} onStart={start}/>
        : (
          <Game
            key={screen.id}
            start={screen.start}
            onLoad={(save: ISave) => start({kind: 'load', save})}
            onTitle={toTitle}
            onLoadFailed={loadFailed}
          />
        )}
      {failure && (
        <ConfirmDialog
          title='Couldn&apos;t load the save'
          message={failure}
          confirmLabel='OK'
          onConfirm={() => setFailure(undefined)}
          onCancel={() => setFailure(undefined)}
        />
      )}
    </ErrorBoundary>
  );
}

export default function App() {
  usePreferences();
  return (
    <>
      <GameStage>
        <Screens/>
        {/* after every screen, so Tab reaches the corner last, and above every overlay, so they always work */}
        <CornerControls/>
      </GameStage>
      <TooltipLayer/>
    </>
  );
}
