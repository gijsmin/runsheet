type Span = {
  setAttribute: (key: string, value: unknown) => void;
};

export const init = (): void => undefined;

export const startSpan = <T>(
  _options: unknown,
  callback: (span: Span) => T,
): T => callback({ setAttribute: () => undefined });

export const wrap = <T>(component: T): T => component;
