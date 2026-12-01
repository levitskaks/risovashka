// Every phrase the mascot says. tools/voice.mjs records each one into
// audio/ with a natural voice; anything missing falls back to browser speech.
import { LESSONS } from './lessons.js';
import { PALETTE, TOOLS } from './board.js';

export const P = {
  hello: 'Привет! Я Карандашик. Давай рисовать!',
  helloName: (n) => `Привет, ${n}! Я Карандашик. Давай рисовать!`,
  mascotTaps: ['Хи-хи, щекотно!', 'Давай рисовать!', 'Я Карандашик!', 'Выбери картинку!'],
  locked: 'Сначала нарисуй картинку перед этой!',
  letsDraw: (l) => `Давай нарисуем ${l.acc}!`,
  traceHint: 'Проведи пальчиком по пунктирной линии!',
  watchHint: 'Повтори линию пальчиком!',
  praise: {
    3: ['Супер!', 'Здорово!', 'Прекрасно!', 'Отлично получилось!', 'Вау, как красиво!'],
    2: ['Хорошо!', 'Молодец!', 'Классно!', 'Получается!'],
    1: ['Хорошая попытка!', 'Неплохо! Идём дальше.', 'Молодец, что стараешься!'],
  },
  colorTime: 'Ура! Рисунок готов. Теперь раскрасим! Выбери цвет и нажми внутри картинки.',
  photo: 'Какой рисунок! Сфотографируй его, и он появится в галерее.',
  paperStart: 'Возьми листок и карандаш! Смотри, как я рисую, и повторяй на бумаге.',
  paperPraise: ['Молодец! Смотри дальше.', 'Отлично! Следующий шаг.', 'Здорово! Рисуем дальше.'],
  paperColor: 'Рисунок готов! Раскрась его цветными карандашами. А потом сфотографируй, и он появится в галерее.',
  modeScreen: 'Рисуем пальчиком на экране!',
  modePaper: 'Рисуем карандашом на бумаге! Я покажу, а ты повторяй.',
  cheer: ['Ура!', 'Какая красота!', 'Вот это да!'],
  cheer2: ['Получилось просто супер!', 'Выглядит чудесно!', 'Вышло замечательно!'],
  newSticker: 'Держи новую наклейку!',
  studio: 'Рисуй что хочешь! А ещё можно выбрать раскраску.',
  drawFirst: 'Сначала нарисуй что-нибудь!',
  saved: 'Какой красивый рисунок! Я сохранил его в галерею.',
  pickPage: 'Выбери раскраску!',
  pageColor: 'Выбери цвет и нажми внутри картинки.',
  galleryEmpty: 'Здесь пока пусто. Давай что-нибудь нарисуем!',
  gallery: 'Вот твои рисунки!',
  stickersNone: 'Рисуй картинки и собирай наклейки!',
  stickers: 'Смотри, сколько у тебя наклеек!',
  stickerLocked: 'Эту наклейку можно получить, если нарисовать новую картинку!',
};

const flat = (v) => (Array.isArray(v) ? v : typeof v === 'object' ? Object.values(v).flat() : [v]);

// All static phrases, for the recording script.
export function allPhrases(names = []) {
  const out = new Set();
  for (const v of Object.values(P)) if (typeof v !== 'function') flat(v).forEach((t) => out.add(t));
  for (const l of LESSONS) {
    out.add(l.title);
    out.add(P.letsDraw(l));
    l.steps.forEach((s) => out.add(s.say));
  }
  Object.values(TOOLS).forEach((t) => out.add(t.name));
  PALETTE.forEach(([, n]) => out.add(n));
  names.forEach((n) => out.add(P.helloName(n)));
  return [...out];
}
