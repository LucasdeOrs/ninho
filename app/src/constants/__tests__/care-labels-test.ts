import {
  CARE_LABELS,
  CARE_NOT_SAVED_MESSAGE,
  CARE_REJECTED_MESSAGE,
  CARE_FAILED_MESSAGE,
  careFeedback,
  careSentence,
  heartsFeedback,
  heartsText,
  moodSentence,
  NEED_LABELS,
  needValueText,
  streakText,
} from '@/constants/care-labels';
import { CARE_KINDS, MOODS, NEEDS, type CareKind } from '@/game';

describe('care labels', () => {
  test('names every care and every need in Portuguese', () => {
    expect(Object.keys(CARE_LABELS)).toEqual([...CARE_KINDS]);
    expect(Object.keys(NEED_LABELS)).toEqual([...NEEDS]);
    expect(CARE_LABELS).toEqual({
      feed: 'Alimentar',
      bathe: 'Dar banho',
      play: 'Brincar',
      sleep: 'Pôr para dormir',
    });
    expect(NEED_LABELS).toEqual({
      hunger: 'Fome',
      hygiene: 'Limpeza',
      fun: 'Diversão',
      energy: 'Energia',
    });
  });

  test.each([
    ['feed', 'Ana alimentou Bolinha'],
    ['bathe', 'Ana deu banho em Bolinha'],
    ['play', 'Ana brincou com Bolinha'],
    ['sleep', 'Ana pôs Bolinha para dormir'],
  ] as [CareKind, string][])('describes the care %s', (kind, sentence) => {
    expect(careSentence(kind, 'Ana', 'Bolinha')).toBe(sentence);
  });
});

describe('careFeedback', () => {
  const base = { who: 'Lucas', pet: 'Bolinha', asleep: false };

  test('just says what was done when the care gave 100%', () => {
    expect(careFeedback({ ...base, kind: 'feed', yield: 1 })).toEqual({
      message: 'Lucas alimentou Bolinha.',
      tone: 'success',
    });
  });

  test.each([0.5, 0.25])('says a repeated care gave less (%p)', (gain) => {
    expect(careFeedback({ ...base, kind: 'bathe', yield: gain })).toEqual({
      message: 'Lucas deu banho em Bolinha. Como foi repetido logo em seguida, rendeu menos.',
      tone: 'success',
    });
  });

  test.each([
    ['feed', 'Lucas alimentou Bolinha. Bolinha acabou de comer bastante'],
    ['bathe', 'Lucas deu banho em Bolinha. Bolinha acabou de tomar banho'],
    ['play', 'Lucas brincou com Bolinha. Bolinha acabou de brincar bastante'],
  ] as [CareKind, string][])(
    'explains a repetition of %s that made no difference',
    (kind, start) => {
      expect(careFeedback({ ...base, kind, yield: 0 })).toEqual({
        message: `${start}, então desta vez não fez diferença. Tente de novo daqui a pouco.`,
        tone: 'neutral',
      });
    },
  );

  test('says the pet went to sleep', () => {
    expect(careFeedback({ ...base, kind: 'sleep', yield: 1, asleep: true })).toEqual({
      message: 'Lucas pôs Bolinha para dormir.',
      tone: 'success',
    });
  });

  test('says the pet did not want to sleep', () => {
    expect(careFeedback({ ...base, kind: 'sleep', yield: 1, asleep: false })).toEqual({
      message: 'Lucas tentou pôr Bolinha para dormir, mas Bolinha não estava com sono.',
      tone: 'neutral',
    });
  });

  test('has clear messages for a refused care', () => {
    expect(CARE_REJECTED_MESSAGE).toContain('data e a hora do aparelho');
    expect(CARE_FAILED_MESSAGE).toBe('Algo deu errado com este cuidado. Tente de novo.');
    expect(CARE_NOT_SAVED_MESSAGE).toBe(
      'Não deu para salvar o cuidado no aparelho. Tente de novo.',
    );
  });
});

describe('heartsText', () => {
  test.each([
    [0, '0 corações'],
    [1, '1 coração'],
    [2, '2 corações'],
    [540, '540 corações'],
  ])('%p hearts', (count, text) => {
    expect(heartsText(count)).toBe(text);
  });
});

describe('heartsFeedback', () => {
  const none = { care: 0, coupleBonus: 0, dailyCapReached: false };

  test('says how many hearts the care gave', () => {
    expect(heartsFeedback({ ...none, care: 5 })).toBe('+5 corações.');
    expect(heartsFeedback({ ...none, care: 1 })).toBe('+1 coração.');
  });

  test('promises nothing for a care that gave no hearts', () => {
    expect(heartsFeedback(none)).toBeNull();
  });

  test('announces the couple bonus', () => {
    expect(heartsFeedback({ ...none, care: 2, coupleBonus: 10 })).toBe(
      '+2 corações. Vocês dois cuidaram hoje: +10 corações.',
    );
  });

  test('announces the couple bonus even when the care itself gave nothing', () => {
    expect(heartsFeedback({ ...none, coupleBonus: 10 })).toBe(
      'Vocês dois cuidaram hoje: +10 corações.',
    );
  });

  test('says the care reached the daily cap', () => {
    expect(heartsFeedback({ ...none, care: 3, dailyCapReached: true })).toBe(
      '+3 corações. Com isso, vocês chegaram ao máximo de corações dos cuidados de hoje.',
    );
  });

  test('explains a care that gave no hearts because of the daily cap', () => {
    expect(heartsFeedback({ ...none, dailyCapReached: true })).toBe(
      'Os cuidados de hoje já renderam o máximo de corações. Amanhã tem mais.',
    );
  });

  test('keeps the couple bonus after the daily cap, which does not limit it', () => {
    expect(heartsFeedback({ care: 0, coupleBonus: 10, dailyCapReached: true })).toBe(
      'Os cuidados de hoje já renderam o máximo de corações. Amanhã tem mais. ' +
        'Vocês dois cuidaram hoje: +10 corações.',
    );
  });
});

describe('moodSentence', () => {
  test.each([
    ['happy', 'Bolinha está feliz'],
    ['normal', 'Bolinha está tranquilo'],
    ['sad', 'Bolinha está triste'],
    ['hungry', 'Bolinha está com fome'],
    ['sleepy', 'Bolinha está com sono'],
    ['dirty', 'Bolinha está sujinho'],
  ] as const)('awake and %s', (mood, sentence) => {
    expect(moodSentence('Bolinha', mood, false)).toBe(sentence);
  });

  test('says the pet is asleep, whatever the mood', () => {
    for (const mood of MOODS.filter((m) => m !== 'sad')) {
      expect(moodSentence('Bolinha', mood, true)).toBe('Bolinha está dormindo');
    }
  });

  test('does not hide that a sleeping pet is sad', () => {
    expect(moodSentence('Bolinha', 'sad', true)).toBe('Bolinha está dormindo, mas está triste');
  });
});

describe('streakText', () => {
  test.each([
    [0, '0 dias seguidos'],
    [1, '1 dia seguido'],
    [2, '2 dias seguidos'],
    [30, '30 dias seguidos'],
  ])('%p days', (days, text) => {
    expect(streakText(days)).toBe(text);
  });
});

describe('needValueText', () => {
  test('says the value in words and whether it is low', () => {
    expect(needValueText(70, false)).toBe('70 por cento');
    expect(needValueText(12, true)).toBe('12 por cento, baixa');
  });
});
