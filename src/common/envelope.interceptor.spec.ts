import { of, firstValueFrom } from 'rxjs';
import { EnvelopeInterceptor } from './envelope.interceptor.js';
import { ApiCode } from './http-code.js';

describe('EnvelopeInterceptor', () => {
  it('wraps handler data in a success envelope', async () => {
    const interceptor = new EnvelopeInterceptor();
    const next = { handle: () => of({ content: 'hi' }) };

    const result = await firstValueFrom(
      interceptor.intercept({} as never, next),
    );

    expect(result).toEqual({
      code: ApiCode.SUCCESS,
      message: '',
      data: { content: 'hi' },
    });
  });
});