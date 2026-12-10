import { createRef } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CaptchaInput } from './captcha-input';
const getCaptcha = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api', () => ({ captchaApi: { getCaptcha } }));
it('keeps refresh callable after typing and replaces a consumed captcha', async () => {
  getCaptcha.mockResolvedValueOnce({success:true,data:{captchaId:'first',captchaSvg:'<svg />'}})
    .mockResolvedValueOnce({success:true,data:{captchaId:'second',captchaSvg:'<svg />'}});
  const ref = createRef();
  const changed = vi.fn();
  render(<CaptchaInput ref={ref} onCaptchaChange={changed} />);
  await waitFor(() => expect(changed).toHaveBeenCalledWith('first', ''));
  fireEvent.change(screen.getByLabelText('验证码'), {target:{value:'3'}});
  expect(typeof ref.current.refresh).toBe('function');
  await act(async () => ref.current.refresh());
  await waitFor(() => expect(changed).toHaveBeenLastCalledWith('second', ''));
  expect(screen.getByLabelText('验证码')).toHaveValue('');
});
