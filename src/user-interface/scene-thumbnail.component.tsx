import {CSSProperties} from 'react';
import {IScene} from '../engine/story/IScene';
import SceneView from './scene-view.component';
import './scene-thumbnail.component.css';
import {STAGE_HEIGHT, STAGE_WIDTH} from './stageScale';

interface IProps {
  scene: IScene;
  /** The line on screen when it was saved, drawn in a small text box. */
  speaker?: string;
  text?: string;
  /** Width on the stage, in pixels. The height follows at 16:9. */
  width: number;
}

/**
 * A save's picture: the saved scene drawn at full size, then scaled down, so it
 * matches the game exactly and costs nothing to store. It isn't a screenshot,
 * so it follows the art when placeholders are replaced.
 */
export default function SceneThumbnail({scene, speaker, text, width}: IProps) {
  const scale = width / STAGE_WIDTH;
  return (
    <div className='scene-thumbnail' style={{width, height: STAGE_HEIGHT * scale}} aria-hidden>
      <div
        className='scene-thumbnail-stage'
        style={{width: STAGE_WIDTH, height: STAGE_HEIGHT, transform: `scale(${scale})`} as CSSProperties}
      >
        <SceneView scene={scene}/>
        {text && (
          <div className='scene-thumbnail-box'>
            {speaker && <div className='scene-thumbnail-name'>{speaker}</div>}
            <p>{text}</p>
          </div>
        )}
      </div>
    </div>
  );
}
