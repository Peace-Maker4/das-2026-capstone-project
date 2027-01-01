export class DomainError extends Error {
  constructor(first, second) {
    const firstIsCode =
      typeof first === 'string' &&
      /^[A-Z][A-Z0-9_]*$/.test(first);

    const message = firstIsCode ? second : first;
    const code = firstIsCode ? first : second;

    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}