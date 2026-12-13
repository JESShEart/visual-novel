/** Who made what, shown in Options > About. Keep it in step with "Credits" in README.md. */
export interface ICredit {
  readonly role: string;
  readonly names: readonly string[];
}

export const CREDITS: readonly ICredit[] = [
  {role: 'Created by', names: ['Jesse Hart (@JESShEart)']},
  {role: 'Built with', names: ['Claude, by Anthropic']},
  {role: 'Story engine', names: ['ink by inkle, run by inkjs (MIT License)']},
  {role: 'Icons', names: ['Lucide (ISC License)']},
  {role: 'Placeholder art', names: ['From Dawnward, by the same author. To be replaced.']},
  {role: 'Placeholder music', names: ['Calming RPG Town Theme by Destin715 (CC0)', 'Fantasy - Grasslands by Doge (CC0)']},
  {role: 'Sound effects', names: ['Synthesized in code']},
];
