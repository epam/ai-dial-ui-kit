import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, test, vi } from 'vitest';

import type { JsonSchema } from '@/models/json-schema';
import { SchemaDisplayMode, SchemaRendererVariant } from '@/types/json-schema';
import { SchemaRenderer } from './SchemaRenderer';
import type { SchemaRendererHandle, SchemaRendererProps } from './types';

/** The header row of the section whose toggle is named `title`. */
const sectionHeader = (title: string | RegExp): HTMLElement =>
  screen.getByRole('button', { name: title }).parentElement as HTMLElement;

describe('Dial UI Kit :: SchemaRenderer (2.0) controlled fields', () => {
  describe('unambiguous paths', () => {
    test('dotted and nested names stay apart', async () => {
      const user = userEvent.setup();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          skipUntouched
          schema={{
            properties: {
              config: {
                title: 'Config',
                type: 'object',
                required: ['a.b'],
                properties: {
                  'a.b': { title: 'Dotted', type: 'string' },
                  a: {
                    title: 'A',
                    type: 'object',
                    required: ['b'],
                    properties: { b: { title: 'Nested', type: 'string' } },
                  },
                },
              },
            },
          }}
          defaultValue={{ config: { a: {} } }}
        />,
      );

      const dotted = screen.getByRole('textbox', { name: /^Dotted/ });
      await user.type(dotted, 'x');
      await user.clear(dotted);

      expect(dotted).toHaveAccessibleDescription('"Dotted" is required');
      expect(dotted).toHaveAttribute('aria-invalid', 'true');
      const nested = screen.getByRole('textbox', { name: /^Nested/ });
      expect(nested).not.toHaveAccessibleDescription(/required/);
      expect(nested).not.toHaveAttribute('aria-invalid', 'true');
      expect(within(sectionHeader('A')).queryByText(/error/)).toBeNull();
    });

    test('array required errors count only at the item that misses them', () => {
      render(
        <SchemaRenderer
          schema={{
            properties: {
              people: {
                title: 'People',
                type: 'array',
                items: {
                  type: 'object',
                  required: ['name'],
                  properties: { name: { title: 'Name', type: 'string' } },
                },
              },
            },
          }}
          defaultValue={{ people: [{ name: 'Ann' }, {}] }}
        />,
      );

      expect(
        within(sectionHeader('Item 1: Ann')).queryByText(/error/),
      ).toBeNull();
      expect(
        within(sectionHeader('Item 2')).getByText('1 error'),
      ).toBeInTheDocument();
    });
  });

  describe('controlled value', () => {
    const titleSchema: JsonSchema = {
      properties: {
        title: { title: 'Title', type: 'string' },
        mode: { title: 'Mode', type: 'string', default: 'x' },
      },
    };

    const ControlledForm = ({
      initial,
      schema = titleSchema,
      onChange,
    }: {
      initial: Record<string, unknown>;
      schema?: JsonSchema;
      onChange?: (value: Record<string, unknown>) => void;
    }) => {
      const [value, setValue] = useState(initial);
      return (
        <>
          <button
            type="button"
            onClick={() => setValue({ title: 'Published' })}
          >
            Reset
          </button>
          <SchemaRenderer
            variant={SchemaRendererVariant.Flat}
            schema={schema}
            value={value}
            onChange={(next) => {
              setValue(next);
              onChange?.(next);
            }}
          />
        </>
      );
    };

    test('resets from outside without a key change', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <ControlledForm initial={{ title: 'Draft' }} onChange={onChange} />,
      );

      const title = screen.getByRole('textbox', { name: 'Title' });
      await user.type(title, '!');
      expect(title).toHaveValue('Draft!');
      expect(onChange).toHaveBeenLastCalledWith({ title: 'Draft!' });

      await user.click(screen.getByRole('button', { name: 'Reset' }));
      expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue(
        'Published',
      );
    });

    test('injects no defaults and emits nothing on mount', () => {
      const onChange = vi.fn();
      const onDefaultValues = vi.fn();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={titleSchema}
          value={{}}
          defaultValue={{ mode: 'ignored' }}
          onChange={onChange}
          onDefaultValues={onDefaultValues}
        />,
      );

      expect(screen.getByRole('textbox', { name: 'Mode' })).toHaveValue('');
      expect(onChange).not.toHaveBeenCalled();
      expect(onDefaultValues).not.toHaveBeenCalled();
    });

    test('a map follows an external change', () => {
      const schema: JsonSchema = {
        properties: {
          limits: {
            title: 'Limits',
            type: 'object',
            additionalProperties: { type: 'number' },
          },
        },
      };
      const { rerender } = render(
        <SchemaRenderer schema={schema} value={{ limits: { alpha: 0 } }} />,
      );

      rerender(
        <SchemaRenderer
          schema={schema}
          value={{ limits: { alpha: 0, beta: 1 } }}
        />,
      );

      const keys = screen.getAllByRole('textbox', { name: 'Key' });
      expect(keys.map((input) => (input as HTMLInputElement).value)).toEqual([
        'alpha',
        'beta',
      ]);
      expect(screen.getByRole('spinbutton', { name: 'beta' })).toHaveValue(1);
    });

    test('typing invalid JSON is not overwritten by the same value', async () => {
      const user = userEvent.setup();
      const schema: JsonSchema = {
        properties: { blob: { title: 'Blob', type: 'object' } },
      };
      const value = { blob: { a: 1 } };
      const { rerender } = render(
        <SchemaRenderer schema={schema} value={value} />,
      );

      const blob = screen.getByRole('textbox', { name: 'Blob' });
      await user.clear(blob);
      await user.type(blob, '{{"a":');
      rerender(<SchemaRenderer schema={schema} value={value} />);
      expect(blob).toHaveValue('{"a":');

      // an equal value built anew is no external change either
      rerender(<SchemaRenderer schema={schema} value={{ blob: { a: 1 } }} />);
      expect(blob).toHaveValue('{"a":');

      rerender(<SchemaRenderer schema={schema} value={{ blob: { b: 2 } }} />);
      expect(blob).toHaveValue('{\n  "b": 2\n}');
    });

    test('array items passed back by reference keep their expanded state', async () => {
      const user = userEvent.setup();
      const schema: JsonSchema = {
        properties: {
          people: {
            title: 'People',
            type: 'array',
            items: {
              type: 'object',
              properties: { name: { title: 'Name', type: 'string' } },
            },
          },
        },
      };
      const first = { name: 'Ann' };
      const second = { name: 'Bob' };
      const { rerender } = render(
        <SchemaRenderer schema={schema} value={{ people: [first, second] }} />,
      );

      await user.click(screen.getByRole('button', { name: 'Item 2: Bob' }));
      expect(
        screen.getByRole('button', { name: 'Item 2: Bob' }),
      ).toHaveAttribute('aria-expanded', 'false');

      rerender(
        <SchemaRenderer schema={schema} value={{ people: [first, second] }} />,
      );
      expect(
        screen.getByRole('button', { name: 'Item 2: Bob' }),
      ).toHaveAttribute('aria-expanded', 'false');

      // a replaced item is a new item, shown with the default expanded state
      rerender(
        <SchemaRenderer
          schema={schema}
          value={{ people: [first, { name: 'Bob' }] }}
        />,
      );
      expect(
        screen.getByRole('button', { name: 'Item 2: Bob' }),
      ).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('external errors', () => {
    /** The content region a section's toggle controls. */
    const sectionContent = (title: string): HTMLElement => {
      const id = screen
        .getByRole('button', { name: title })
        .getAttribute('aria-controls');
      return document.getElementById(id ?? '') as HTMLElement;
    };

    test('an error on a dotted property name shows at that field only', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={{
            properties: {
              config: {
                title: 'Config',
                type: 'object',
                properties: {
                  'announcement.title': {
                    title: 'Dotted title',
                    type: 'string',
                  },
                  announcement: {
                    title: 'Announcement',
                    type: 'object',
                    properties: {
                      title: { title: 'Nested title', type: 'string' },
                    },
                  },
                },
              },
            },
          }}
          defaultValue={{ config: { announcement: {} } }}
          errors={{ '/config/announcement.title': ['Too long'] }}
        />,
      );

      const dotted = screen.getByRole('textbox', { name: 'Dotted title' });
      expect(dotted).toHaveAccessibleDescription('Too long');
      expect(dotted).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getAllByText('Too long')).toHaveLength(1);

      const nested = screen.getByRole('textbox', { name: 'Nested title' });
      expect(nested).not.toHaveAccessibleDescription('Too long');
      expect(nested).not.toHaveAttribute('aria-invalid', 'true');
      expect(
        within(sectionHeader('Config')).getByText('1 error'),
      ).toBeInTheDocument();
      expect(
        within(sectionHeader('Announcement')).queryByText(/error/),
      ).toBeNull();
    });

    test('an error inside a collapsed section is counted, then shown once expanded', async () => {
      const user = userEvent.setup();
      render(
        <SchemaRenderer
          schema={{
            properties: {
              items: {
                title: 'Items',
                type: 'array',
                items: {
                  type: 'object',
                  properties: { label: { title: 'Label', type: 'string' } },
                },
              },
            },
          }}
          defaultValue={{ items: [{}, {}, {}] }}
          errors={{ '/items/2/label': ['Bad label'] }}
        />,
      );

      await user.click(screen.getByRole('button', { name: 'Items' }));
      expect(screen.getByRole('button', { name: 'Items' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      expect(
        within(sectionHeader('Items')).getByText('1 error'),
      ).toBeInTheDocument();
      expect(screen.queryByText('Bad label')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Items' }));

      const labels = screen.getAllByRole('textbox', { name: /^Label/ });
      expect(labels[2]).toHaveAccessibleDescription('Bad label');
      expect(labels[0]).not.toHaveAccessibleDescription('Bad label');
      expect(
        within(sectionHeader('Item 3')).getByText('1 error'),
      ).toBeInTheDocument();
      expect(within(sectionHeader('Item 1')).queryByText(/error/)).toBeNull();
    });

    test('an error at an unknown path shows at the nearest rendered section', () => {
      render(
        <SchemaRenderer
          schema={{
            properties: {
              config: {
                title: 'Config',
                type: 'object',
                properties: { known: { title: 'Known', type: 'string' } },
              },
            },
          }}
          errors={{ '/config/unknownKey': ['Unknown setting'] }}
        />,
      );

      expect(
        within(sectionContent('Config')).getByText('Unknown setting'),
      ).toBeInTheDocument();
      expect(screen.getAllByText('Unknown setting')).toHaveLength(1);
      expect(
        within(sectionHeader('Config')).getByText('1 error'),
      ).toBeInTheDocument();
    });

    test("a section's error clearing keeps its fields mounted and focused", async () => {
      const user = userEvent.setup();
      const schema: JsonSchema = {
        properties: {
          config: {
            title: 'Config',
            type: 'object',
            required: ['title'],
            properties: { title: { title: 'Title', type: 'string' } },
          },
        },
      };
      /* As a validating host does, the errors belong to the last checked value. */
      const Form = () => {
        const [value, setValue] = useState<Record<string, unknown>>({
          config: {},
        });
        const [errors, setErrors] = useState<Record<string, string[]>>({
          '/config': ['Title is required'],
        });
        return (
          <SchemaRenderer
            schema={schema}
            value={value}
            errors={errors}
            onChange={(next) => {
              setValue(next);
              setErrors({});
            }}
          />
        );
      };
      render(<Form />);
      expect(
        within(sectionContent('Config')).getByText('Title is required'),
      ).toBeInTheDocument();

      const input = screen.getByRole('textbox', { name: 'Title' });
      await user.click(input);
      await user.keyboard('abcdef');

      expect(screen.queryByText('Title is required')).not.toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Title' })).toBe(input);
      expect(input).toHaveValue('abcdef');
      expect(input).toHaveFocus();
    });

    test('an error with no rendered ancestor shows at the top of the form', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={{ properties: { name: { title: 'Name', type: 'string' } } }}
          errors={{ '': ['Form error'], '/missing/deep': ['Lost'] }}
        />,
      );

      expect(screen.getByText('Form error')).toBeInTheDocument();
      expect(screen.getByText('Lost')).toBeInTheDocument();
    });

    test('errors reach a switch, a radio group and a constant input', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={{
            properties: {
              enabled: { title: 'Enabled', type: 'boolean' },
              mode: {
                title: 'Mode',
                type: 'string',
                enum: ['a', 'b'],
                enumDisplay: SchemaDisplayMode.Radio,
              },
              kind: { title: 'Kind', type: 'string', const: 'fixed' },
            },
          }}
          errors={{
            '/enabled': ['Must be on'],
            '/mode': ['Pick one'],
            '/kind': ['Fixed is retired'],
          }}
        />,
      );

      const toggle = screen.getByRole('switch', { name: 'Enabled' });
      expect(toggle).toHaveAccessibleDescription('Must be on');
      expect(toggle).toHaveAttribute('aria-invalid', 'true');

      const group = screen.getByRole('radiogroup', { name: 'Mode' });
      expect(group).toHaveAccessibleDescription('Pick one');
      expect(group).toHaveAttribute('aria-invalid', 'true');

      const kind = screen.getByRole('textbox', { name: 'Kind' });
      expect(kind).toHaveAccessibleDescription('Fixed is retired');
      expect(kind).toHaveAttribute('aria-invalid', 'true');
    });

    test('an unlabelled field shows its errors inline, and ignores skipUntouched', () => {
      render(
        <SchemaRenderer
          skipUntouched
          schema={{ properties: { name: { title: 'Name', type: 'string' } } }}
          errors={{ '/name': ['Taken', 'Too short'] }}
        />,
      );

      const name = screen.getByRole('textbox', { name: 'Name' });
      expect(name).toHaveAccessibleDescription('Taken Too short');
      expect(name).toHaveAttribute('aria-invalid', 'true');
      expect(
        within(sectionHeader('Name')).getByText('2 errors'),
      ).toBeInTheDocument();
    });

    test('a custom control receives its exact errors and draws them itself', () => {
      const renderField: SchemaRendererProps['renderField'] = (
        path,
        _schema,
        element,
        field,
      ) =>
        path.length === 1 && path[0] === 'name' ? (
          <p>{`custom: ${field.errors.join(', ')}`}</p>
        ) : (
          element
        );
      render(
        <SchemaRenderer
          schema={{ properties: { name: { title: 'Name', type: 'string' } } }}
          errors={{ '/name': ['Taken'] }}
          renderField={renderField}
        />,
      );

      expect(screen.getByText('custom: Taken')).toBeInTheDocument();
      expect(screen.queryByText('Taken')).not.toBeInTheDocument();
    });
  });

  describe('focusPath', () => {
    const featuresSchema: JsonSchema = {
      properties: {
        name: { title: 'Name', type: 'string' },
        features: {
          title: 'Features',
          type: 'object',
          properties: {
            'usage.limits': {
              title: 'Usage limits',
              type: 'object',
              properties: { enabled: { title: 'Enabled', type: 'boolean' } },
            },
          },
        },
      },
    };

    test('expands collapsed sections and focuses the field', async () => {
      const ref = createRef<SchemaRendererHandle>();
      render(
        <SchemaRenderer
          ref={ref}
          schema={featuresSchema}
          defaultExpanded={false}
        />,
      );
      expect(
        screen.queryByRole('switch', { name: 'Enabled' }),
      ).not.toBeInTheDocument();

      let result: boolean | undefined;
      await act(async () => {
        result = await ref.current?.focusPath([
          'features',
          'usage.limits',
          'enabled',
        ]);
      });

      expect(result).toBe(true);
      expect(screen.getByRole('button', { name: 'Features' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      expect(screen.getByRole('switch', { name: 'Enabled' })).toHaveFocus();
    });

    test('focuses the nearest rendered ancestor when the field has no target', async () => {
      const ref = createRef<SchemaRendererHandle>();
      render(<SchemaRenderer ref={ref} schema={featuresSchema} />);

      let result: boolean | undefined;
      await act(async () => {
        result = await ref.current?.focusPath(['features', 'missing']);
      });

      expect(result).toBe(true);
      expect(screen.getByRole('button', { name: 'Features' })).toHaveFocus();
    });

    test('focuses the element a custom field gives its fieldId', async () => {
      const ref = createRef<SchemaRendererHandle>();
      render(
        <SchemaRenderer
          ref={ref}
          variant={SchemaRendererVariant.Flat}
          schema={featuresSchema}
          renderField={(path, _schema, element, field) =>
            path.length === 1 && path[0] === 'name' ? (
              <button type="button" id={field.fieldId}>
                Pick a name
              </button>
            ) : (
              element
            )
          }
        />,
      );

      await act(async () => {
        await ref.current?.focusPath(['name']);
      });

      const custom = screen.getByRole('button', { name: /^Name/ });
      expect(custom).toHaveTextContent('Pick a name');
      expect(custom).toHaveFocus();
    });

    test('changes nothing and resolves false when nothing is on the path', async () => {
      const ref = createRef<SchemaRendererHandle>();
      render(<SchemaRenderer ref={ref} schema={featuresSchema} />);
      const name = screen.getByRole('textbox', { name: 'Name' });
      name.focus();

      let result: boolean | undefined;
      await act(async () => {
        result = await ref.current?.focusPath(['nope']);
      });

      expect(result).toBe(false);
      expect(name).toHaveFocus();
    });

    test('scrolls without animation under reduced motion', async () => {
      const scrollIntoView = vi.fn();
      const original = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = scrollIntoView;
      const matchMedia = vi.fn(
        (query: string) =>
          ({
            matches: query === '(prefers-reduced-motion: reduce)',
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
          }) as unknown as MediaQueryList,
      );
      vi.stubGlobal('matchMedia', matchMedia);
      const ref = createRef<SchemaRendererHandle>();
      render(<SchemaRenderer ref={ref} schema={featuresSchema} />);

      try {
        await act(async () => {
          await ref.current?.focusPath(['name']);
        });

        expect(scrollIntoView).toHaveBeenCalledWith({
          block: 'nearest',
          behavior: 'instant',
        });
      } finally {
        Element.prototype.scrollIntoView = original;
        vi.unstubAllGlobals();
      }
    });

    test('the form never moves focus on its own', () => {
      render(
        <SchemaRenderer schema={featuresSchema} errors={{ '/name': ['x'] }} />,
      );

      expect(document.body).toHaveFocus();
    });
  });
});
