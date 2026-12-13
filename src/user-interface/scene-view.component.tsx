import {IScene, IStagedCharacter} from '../engine/story/IScene';
import {assetUrl, characterAsset} from './assets';
import {framingStyle, isMirrored} from './framing';
import './scene-view.component.css';

/** A neutral stand-in for a character with no art yet: a silhouette with their id on it. */
function Silhouette({id}: {id: string}) {
  return (
    <div className='scene-silhouette'>
      <div className='scene-silhouette-head'/>
      <div className='scene-silhouette-body'><span>{id}</span></div>
    </div>
  );
}

function Character({character}: {character: IStagedCharacter}) {
  const art = characterAsset(character.id, character.pose);
  const mirrored = isMirrored(art?.framing, character.flipped);
  return (
    <div
      className={`scene-character scene-character--${character.position}${mirrored ? ' scene-character--mirrored' : ''}`}
      style={framingStyle(art?.framing, character.flipped)}
    >
      {art ? <img src={art.url} alt='' draggable={false}/> : <Silhouette id={character.id}/>}
    </div>
  );
}

/**
 * The scene behind the text: its background and whoever is on stage. Saves draw
 * it small as their thumbnail (scene-thumbnail.component.tsx), so it takes all it
 * needs from the scene and nothing from the game around it. A background with no
 * art shows a plain gradient, so a story can be written before its art exists.
 */
export default function SceneView({scene}: {scene: IScene}) {
  const background = assetUrl('backgrounds', scene.background);
  return (
    <div className='scene-view' aria-hidden>
      {background
        ? <img key={background} className='scene-background' src={background} alt='' draggable={false}/>
        : <div className='scene-background scene-background--none'/>}
      {scene.characters.map((character) => <Character key={character.id} character={character}/>)}
    </div>
  );
}
