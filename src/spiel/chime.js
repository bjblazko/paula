// Der Glockenton, ohne Tondatei: ein paar ausklingende Teiltöne.
import { play } from '../technik/sound.js';

const TONES = [[1, .5, 1.6], [2.01, .28, 1.1], [2.76, .2, .8], [5.4, .08, .4]], PITCH = 880, LOUD = .22;
export const chime = () => play(TONES, PITCH, LOUD);
