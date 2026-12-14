import { Storage } from 'happy-dom';

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: new Storage(),
});
