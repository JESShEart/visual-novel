import {useEffect, useState} from 'react';
import {ILine} from '../engine/story/IScene';
import './text-box.component.css';

interface IProps {
  line?: ILine;
  /** Characters per second, or Infinity to show the line at once. */
  speed: number;
  /** Shows the whole line now, such as when the player presses on while it types. */
  complete: boolean;
  onComplete: () => void;
  /** Says each new line through screen readers. */
  announce: boolean;
}

/** Types a line out at the text speed, then calls onComplete. A new line remounts the text box, so it starts from nothing. */
function useTyping(text: string, speed: number, complete: boolean, onComplete: () => void): number {
  const [typed, setTyped] = useState(0);
  const instant = complete || speed === Infinity || text.length === 0;
  useEffect(() => {
    if (instant) {
      if (!complete) { onComplete(); }
      return undefined;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const count = Math.min(text.length, Math.floor(((now - start) / 1000) * speed));
      setTyped(count);
      if (count >= text.length) { onComplete(); } else { frame = requestAnimationFrame(tick); }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // onComplete is a fresh function each render; the typing restarts only for a new line or speed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed, instant]);
  return instant ? text.length : typed;
}

/**
 * The text box along the bottom of the scene: the speaker's name plate and their
 * line, typing out at the text speed. The untyped rest of the line is laid out
 * but invisible, so words never jump to the next line as they appear.
 */
export default function TextBox({line, speed, complete, onComplete, announce}: IProps) {
  const text = line?.text ?? '';
  const shown = useTyping(text, speed, complete, onComplete);
  const done = shown >= text.length;
  return (
    <div className='text-box'>
      {line?.speaker && <div className='text-box-name'>{line.speaker}</div>}
      <p className='text-box-text' aria-hidden>
        {text.slice(0, shown)}
        <span className='text-box-untyped'>{text.slice(shown)}</span>
        {done && line && <span className='text-box-next'/>}
      </p>
      {announce && (
        <p className='visually-hidden' aria-live='polite'>
          {line ? `${line.speaker ? `${line.speaker}: ` : ''}${line.text}` : ''}
        </p>
      )}
    </div>
  );
}
