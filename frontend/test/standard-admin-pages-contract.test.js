import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (file) => readFileSync(resolve(process.cwd(), file), 'utf8');

const standardPages = [
  'src/pages/setting/users/index.jsx',
  'src/pages/setting/roles/index.jsx',
  'src/pages/setting/permissions/index.jsx',
  'src/pages/setting/departments/index.jsx',
  'src/pages/setting/menus/index.jsx',
  'src/pages/setting/sensitive-fields/index.jsx',
  'src/pages/setting/third-party-keys/index.jsx',
  'src/pages/setting/email-templates/index.jsx',
  'src/pages/setting/api-builder/keys/index.jsx',
];

const standardDialogs = [
  'src/components/roles/role-form-dialog.jsx',
  'src/components/departments/department-form-dialog.jsx',
  'src/components/sensitive-fields/sensitive-field-form-dialog.jsx',
  'src/components/third-party-keys/key-form-dialog.jsx',
  'src/components/notification/EmailTemplateFormDialog.jsx',
  'src/pages/user-auth/UserAuthDialog.js',
  'src/pages/setting/api-builder/keys/index.jsx',
];

describe('standard admin pages', () => {
  it.each(standardPages)('%s uses the shared admin page hierarchy', (file) => {
    const source = read(file);

    expect(source).toContain("from '@/components/layout/page-shell'");
    expect(source).toContain('<PageShell');
    expect(source).toContain('<PageHeader');
    expect(source).not.toMatch(/bg-(blue|slate|gray)-/);
    expect(source).not.toMatch(/text-(slate|gray)-/);

    if (source.includes('<PageToolbar')) {
      expect(source.indexOf('<PageHeader')).toBeLessThan(source.indexOf('<PageToolbar'));
      expect(source.indexOf('<PageToolbar')).toBeLessThan(source.indexOf('<PageSurface'));
    }
  });

  it.each(standardDialogs)('%s keeps dialog context and actions reachable', (file) => {
    const source = read(file);

    expect(source).toContain('<Modal');
    expect(source).toContain('title=');
    expect(source).toContain('footer=');
    expect(source).toMatch(/maxHeight: 'calc\(85d?vh/);
    expect(source).toContain("overflowY: 'auto'");
  });

  it('keeps the menu form actions in the native modal footer', () => {
    const source = read('src/components/menus/menu-form-dialog.jsx');

    expect(source).toContain('<Modal');
    expect(source).toContain('title=');
    expect(source).toContain("maxHeight: 'calc(100dvh - 48px)'");
    expect(source).toContain("body: { minHeight: 0, overflowY: 'auto' }");
    expect(source).toContain('cancelText="取消"');
    expect(source).toContain("okButtonProps={{ htmlType: 'submit', form: formId");
    expect(source).toContain('<form id={formId}');
    expect(source).not.toContain('footer={null}');
  });
});
