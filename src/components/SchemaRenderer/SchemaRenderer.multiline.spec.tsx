import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, test, vi } from 'vitest';

import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import type { JsonSchema, JsonSchemaDef } from '@/models/json-schema';
import { SchemaRendererVariant, SchemaWidget } from '@/types/json-schema';
import { SchemaRenderer } from './SchemaRenderer';
import type { SchemaRendererHandle, SchemaRendererProps } from './types';

const multiline: JsonSchemaDef['dial:meta'] = {
  'dial:widget': SchemaWidget.Textarea,
};

const announcementSchema: JsonSchema = {
  properties: {
    announcement: {
      title: 'Announcement',
      type: 'object',
      properties: {
        title: { title: 'Title', type: 'string', maxLength: 64 },
        description: {
          title: 'Description',
          type: 'string',
          maxLength: 2000,
          'dial:meta': multiline,
        },
      },
    },
  },
};

const renderAnnouncement = (props: Partial<SchemaRendererProps> = {}) =>
  render(
    <SchemaRenderer
      schema={announcementSchema}
      defaultValue={{ announcement: { description: 'Maintenance tonight' } }}
      {...props}
    />,
  );

const isTextarea = (element: HTMLElement): boolean =>
  element instanceof HTMLTextAreaElement;

describe('Dial UI Kit :: SchemaRenderer (2.0) multiline strings', () => {
  describe('selection', () => {
    test('a string annotated with dial:widget textarea is a text area', () => {
      renderAnnouncement();

      expect(
        isTextarea(screen.getByRole('textbox', { name: 'Description' })),
      ).toBe(true);
      expect(isTextarea(screen.getByRole('textbox', { name: 'Title' }))).toBe(
        false,
      );
    });

    test('maxLength alone keeps a string single-line by default', () => {
      render(
        <SchemaRenderer
          schema={{
            properties: {
              welcome: { title: 'Welcome', type: 'string', maxLength: 1000 },
            },
          }}
        />,
      );

      expect(isTextarea(screen.getByRole('textbox', { name: 'Welcome' }))).toBe(
        false,
      );
    });

    test('multilineMinLength turns a string with a long enough maxLength multiline', () => {
      render(
        <SchemaRenderer
          multilineMinLength={1000}
          variant={SchemaRendererVariant.Flat}
          schema={{
            properties: {
              welcome: { title: 'Welcome', type: 'string', maxLength: 1000 },
              subtitle: { title: 'Subtitle', type: 'string', maxLength: 999 },
              name: { title: 'Name', type: 'string' },
            },
          }}
        />,
      );

      expect(
        isTextarea(screen.getByRole('textbox', { name: /^Welcome/ })),
      ).toBe(true);
      expect(
        isTextarea(screen.getByRole('textbox', { name: /^Subtitle/ })),
      ).toBe(false);
      expect(isTextarea(screen.getByRole('textbox', { name: /^Name/ }))).toBe(
        false,
      );
    });

    test('multilineMinLength skips strings whose format or anchored pattern rules out a line break', () => {
      render(
        <SchemaRenderer
          multilineMinLength={1000}
          variant={SchemaRendererVariant.Flat}
          schema={{
            properties: {
              description: {
                title: 'Description',
                type: 'string',
                minLength: 1,
                maxLength: 2000,
                pattern: '\\S',
              },
              href: {
                title: 'Address',
                type: 'string',
                maxLength: 2048,
                pattern: '^https?://\\S+$',
              },
              homepage: {
                title: 'Homepage',
                type: 'string',
                format: 'uri',
                maxLength: 2048,
              },
              level: {
                title: 'Level',
                type: 'string',
                enum: ['info', 'warning'],
                maxLength: 2000,
              },
            },
          }}
        />,
      );

      expect(
        isTextarea(screen.getByRole('textbox', { name: /^Description/ })),
      ).toBe(true);
      expect(
        isTextarea(screen.getByRole('textbox', { name: /^Address/ })),
      ).toBe(false);
      expect(
        isTextarea(screen.getByRole('textbox', { name: /^Homepage/ })),
      ).toBe(false);
      // an enum stays a select, whatever its maxLength
      expect(
        screen.queryByRole('textbox', { name: /^Level/ }),
      ).not.toBeInTheDocument();
      expect(document.querySelectorAll('textarea')).toHaveLength(1);
    });

    test('a protected or enum string ignores the annotation', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={{
            properties: {
              token: {
                title: 'Token',
                type: 'string',
                isProtected: true,
                'dial:meta': multiline,
              },
              mode: {
                title: 'Mode',
                type: 'string',
                enum: ['a', 'b'],
                'dial:meta': multiline,
              },
            },
          }}
        />,
      );

      expect(document.querySelector('textarea')).toBeNull();
    });
  });

  describe('editing', () => {
    test('keeps line breaks and writes through onChange', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <SchemaRenderer
          schema={announcementSchema}
          defaultValue={{ announcement: {} }}
          onChange={onChange}
        />,
      );

      await user.type(
        screen.getByRole('textbox', { name: 'Description' }),
        'Line one{Enter}Line two',
      );

      expect(onChange).toHaveBeenLastCalledWith({
        announcement: { description: 'Line one\nLine two' },
      });
    });

    test('clearing the text area removes the value, as Input does', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderAnnouncement({ onChange });

      await user.clear(screen.getByRole('textbox', { name: 'Description' }));

      expect(onChange).toHaveBeenLastCalledWith({
        announcement: { description: undefined },
      });
    });

    test('follows a controlled value', () => {
      const { rerender } = render(
        <SchemaRenderer
          schema={announcementSchema}
          value={{ announcement: { description: 'First' } }}
        />,
      );

      rerender(
        <SchemaRenderer
          schema={announcementSchema}
          value={{ announcement: { description: 'Second\nversion' } }}
        />,
      );

      expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
        'Second\nversion',
      );
      expect(screen.getByText('14 / 2000')).toBeInTheDocument();
    });
  });

  describe('character counter', () => {
    test('shows used / maxLength and describes the control with it', () => {
      renderAnnouncement();

      expect(
        screen.getByRole('textbox', { name: 'Description' }),
      ).toHaveAccessibleDescription('19 / 2000');
      expect(
        screen.getByRole('textbox', { name: 'Title' }),
      ).toHaveAccessibleDescription('0 / 64');
    });

    test('shows no counter without maxLength', () => {
      render(
        <SchemaRenderer
          schema={{
            properties: {
              notes: {
                title: 'Notes',
                type: 'string',
                'dial:meta': multiline,
              },
            },
          }}
        />,
      );

      expect(
        screen.getByRole('textbox', { name: 'Notes' }),
      ).not.toHaveAccessibleDescription();
      expect(screen.queryByText(/\/ /)).toBeNull();
    });

    test('takes its text from texts.characterCount', () => {
      renderAnnouncement({
        texts: { characterCount: '{count} of {max} characters' },
      });

      expect(
        screen.getByRole('textbox', { name: 'Description' }),
      ).toHaveAccessibleDescription('19 of 2000 characters');
    });

    test('an empty texts.characterCount turns the counter off', () => {
      renderAnnouncement({ texts: { characterCount: '' } });

      expect(
        screen.getByRole('textbox', { name: 'Description' }),
      ).not.toHaveAccessibleDescription();
      expect(screen.queryByText('19 / 2000')).toBeNull();
    });

    test('counts an emoji as one character, as maxLength does', () => {
      renderAnnouncement({
        defaultValue: { announcement: { description: '👋 hi' } },
      });

      expect(screen.getByText('4 / 2000')).toBeInTheDocument();
    });

    test('lets typing pass the limit and marks the field invalid', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <SchemaRenderer
          schema={{
            properties: {
              note: {
                title: 'Note',
                type: 'string',
                maxLength: 5,
                'dial:meta': multiline,
              },
            },
          }}
          onChange={onChange}
        />,
      );
      const note = screen.getByRole('textbox', { name: 'Note' });

      await user.type(note, 'Hello');
      expect(note).not.toHaveAttribute('aria-invalid');
      expect(screen.getByText('5 / 5')).not.toHaveClass(
        DIAL_KIT_CLASS.errorText,
      );

      await user.type(note, '!');
      expect(onChange).toHaveBeenLastCalledWith({ note: 'Hello!' });
      expect(note).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('6 / 5')).toHaveClass(DIAL_KIT_CLASS.errorText);
    });

    test('marks a single-line string past its limit invalid too', () => {
      render(
        <SchemaRenderer
          schema={{
            properties: {
              code: { title: 'Code', type: 'string', maxLength: 3 },
            },
          }}
          defaultValue={{ code: 'ABCD' }}
        />,
      );

      expect(screen.getByRole('textbox', { name: 'Code' })).toHaveAttribute(
        'aria-invalid',
        'true',
      );
      expect(screen.getByText('4 / 3')).toHaveClass(DIAL_KIT_CLASS.errorText);
    });
  });

  describe('errors, focus and read-only', () => {
    test('shows a server error by pointer next to the counter', () => {
      renderAnnouncement({
        errors: { '/announcement/description': ['Contains a forbidden tag.'] },
      });

      const description = screen.getByRole('textbox', { name: 'Description' });
      expect(description).toHaveAccessibleDescription(
        'Contains a forbidden tag. 19 / 2000',
      );
      expect(description).toHaveAttribute('aria-invalid', 'true');
    });

    test('a labelled field keeps its required error and the counter', async () => {
      const user = userEvent.setup();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          skipUntouched
          schema={{
            required: ['welcome'],
            properties: {
              welcome: {
                title: 'Welcome',
                type: 'string',
                maxLength: 1000,
                'dial:meta': multiline,
              },
            },
          }}
        />,
      );
      const welcome = screen.getByRole('textbox', { name: /^Welcome/ });

      await user.type(welcome, 'x');
      await user.clear(welcome);

      expect(welcome).toHaveAccessibleDescription(
        '"Welcome" is required 0 / 1000',
      );
      expect(welcome).toHaveAttribute('aria-invalid', 'true');
    });

    test('focusPath expands the section and focuses the text area', async () => {
      const ref = createRef<SchemaRendererHandle>();
      renderAnnouncement({ ref, defaultExpanded: false });
      expect(
        screen.queryByRole('textbox', { name: 'Description' }),
      ).not.toBeInTheDocument();

      let result: boolean | undefined;
      await act(async () => {
        result = await ref.current?.focusPath(['announcement', 'description']);
      });

      expect(result).toBe(true);
      expect(
        screen.getByRole('textbox', { name: 'Description' }),
      ).toHaveFocus();
    });

    test('read-only keeps the text area focusable but not editable', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderAnnouncement({ readonly: true, onChange });
      const description = screen.getByRole('textbox', { name: 'Description' });

      expect(description).toHaveAttribute('readonly');
      expect(description).toBeEnabled();
      await user.type(description, 'more');

      expect(description).toHaveFocus();
      expect(description).toHaveValue('Maintenance tonight');
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByText('19 / 2000')).toBeInTheDocument();
    });

    test('renderField replaces the text area and its counter', () => {
      renderAnnouncement({
        renderField: (path, _schema, defaultElement, field) =>
          path.join('/') === 'announcement/description' ? (
            <input
              id={field.fieldId}
              aria-label="Custom description"
              value={String(field.value ?? '')}
              readOnly
            />
          ) : (
            defaultElement
          ),
      });

      expect(
        screen.getByRole('textbox', { name: 'Custom description' }),
      ).toBeInTheDocument();
      expect(document.querySelector('textarea')).toBeNull();
      expect(screen.queryByText('19 / 2000')).toBeNull();
    });
  });
});
