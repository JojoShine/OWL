import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import FileUploader from './FileUploader';
import { uploadApi } from '@/lib/api/system/upload.api';
vi.mock('@/lib/api/system/upload.api', () => ({ uploadApi: { uploadFile: vi.fn(), getFileStreamUrl: (path) => path } }));
vi.mock('@/components/ui/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
it('can replace an existing cover repeatedly and remove it', async () => {
  uploadApi.uploadFile.mockResolvedValueOnce({ data: { path: 'second.png' } }).mockResolvedValueOnce({ data: { path: 'third.png' } });
  function Example() { const [value, setValue] = useState('first.png'); return <FileUploader label="登录背景" value={value} onUpload={setValue} />; }
  const user = userEvent.setup();
  render(<Example />);
  const input = () => screen.getByLabelText('上传登录背景', { selector: 'input' });
  expect(input().closest('.ant-upload')).toBeInTheDocument();
  const file = new File(['image'], 'cover.png', { type: 'image/png' });
  await user.upload(input(), file);
  await waitFor(() => expect(screen.getByAltText('登录背景')).toHaveAttribute('src', 'second.png'));
  expect(input().value).toBe('');
  await user.upload(input(), file);
  await waitFor(() => expect(screen.getByAltText('登录背景')).toHaveAttribute('src', 'third.png'));
  await user.click(screen.getByRole('button', { name: '移除登录背景' }));
  expect(screen.queryByAltText('登录背景')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /点击上传/ })).toBeEnabled();
  expect(input()).toBeEnabled();
});
