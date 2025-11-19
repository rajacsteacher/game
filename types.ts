export enum GameState {
  IDLE = 'IDLE',
  SETUP = 'SETUP',
  LOADING = 'LOADING',
  PLAYING = 'PLAYING',
  SUCCESS = 'SUCCESS',
  GAME_OVER = 'GAME_OVER',
}

export interface WordData {
  word: string;
}
