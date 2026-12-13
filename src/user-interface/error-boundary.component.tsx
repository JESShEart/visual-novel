import {Component, ErrorInfo, ReactNode} from 'react';
import GameButton from './game-button.component';
import './modal.css';

interface IProps {
  children: ReactNode;
  /** Takes the player back to the title screen. */
  onReset: () => void;
}

/**
 * Catches a crash anywhere in the game, so the player sees what happened and a
 * way back instead of a blank page. Their saves are untouched.
 */
export default class ErrorBoundary extends Component<IProps, {error?: Error}> {
  state: {error?: Error} = {};

  static getDerivedStateFromError(error: Error) {
    return {error};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('The game crashed:', error, info.componentStack);
  }

  render() {
    const {error} = this.state;
    if (!error) { return this.props.children; }
    return (
      <div className='modal-scrim'>
        <div className='modal-panel' role='alertdialog' aria-modal aria-label='Something went wrong'>
          <h2>Something went wrong</h2>
          <p>The game hit an error it couldn&apos;t recover from. Your saves are safe.</p>
          <p><code>{error.message}</code></p>
          <div className='modal-actions'>
            <GameButton onClick={() => window.location.reload()}>Reload</GameButton>
            <GameButton variant='primary' onClick={() => { this.setState({error: undefined}); this.props.onReset(); }}>
              Return to title
            </GameButton>
          </div>
        </div>
      </div>
    );
  }
}
