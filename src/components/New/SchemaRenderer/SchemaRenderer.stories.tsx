import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import type { JsonSchema, JsonSchemaDef } from '@/models/json-schema';
import {
  SchemaDisplayMode,
  SchemaOrientation,
  SchemaRendererVariant,
  SchemaWidget,
} from '@/types/json-schema';
import { SchemaRenderer } from './SchemaRenderer';
import type { SchemaRendererProps } from './types';

const primitivesSchema: JsonSchema = {
  properties: {
    name: {
      title: 'Name',
      type: 'string',
      description: 'The name of the configuration.',
    },
    token: {
      title: 'API token',
      type: 'string',
      isProtected: true,
    },
    count: { title: 'Count', type: 'integer', default: 5 },
    temperature: { title: 'Temperature', type: 'number', default: 0.7 },
    enabled: { title: 'Enabled', type: 'boolean', default: true },
    mode: {
      title: 'Mode',
      type: 'string',
      enum: ['fast', 'balanced', 'accurate'],
      default: 'balanced',
    },
    region: {
      title: 'Region',
      type: 'string',
      enum: ['eu', 'us', 'apac'],
      enumDisplay: SchemaDisplayMode.Radio,
      enumOrientation: SchemaOrientation.Row,
      default: 'eu',
    },
    version: { title: 'Schema version', type: 'string', const: 'v2' },
  },
  required: ['name'],
};

const nestedSchema: JsonSchema = {
  $defs: {
    Connection: {
      title: 'Connection',
      type: 'object',
      description: 'Where the service is reached.',
      properties: {
        host: { title: 'Host', type: 'string' },
        port: { title: 'Port', type: 'integer', default: 443 },
        secure: { title: 'Use TLS', type: 'boolean', default: true },
      },
      required: ['host'],
    },
  },
  properties: {
    service: {
      title: 'Service',
      type: 'object',
      properties: {
        name: { title: 'Name', type: 'string' },
        connection: { $ref: '#/$defs/Connection' },
      },
      required: ['name'],
    },
    tags: {
      title: 'Tags',
      type: 'array',
      items: { type: 'string' },
      default: ['internal'],
    },
  },
};

const notificationDefs: JsonSchema['$defs'] = {
  EmailNotification: {
    title: 'Email',
    type: 'object',
    properties: {
      type: { const: 'email', default: 'email', type: 'string' },
      address: { title: 'Email address', type: 'string' },
      subject: { title: 'Subject', type: 'string', default: 'Notification' },
    },
    required: ['address'],
  },
  WebhookNotification: {
    title: 'Webhook',
    type: 'object',
    properties: {
      type: { const: 'webhook', default: 'webhook', type: 'string' },
      url: { title: 'Webhook URL', type: 'string' },
      retries: { title: 'Retries', type: 'integer', default: 3 },
    },
    required: ['url'],
  },
};

const notificationMapping = {
  propertyName: 'type',
  mapping: {
    email: '#/$defs/EmailNotification',
    webhook: '#/$defs/WebhookNotification',
  },
};

const notificationVariants = [
  { $ref: '#/$defs/EmailNotification' },
  { $ref: '#/$defs/WebhookNotification' },
];

const unionsSchema: JsonSchema = {
  $defs: notificationDefs,
  properties: {
    notification: {
      title: 'Notification',
      description: 'How to send notifications.',
      discriminator: notificationMapping,
      oneOf: notificationVariants,
    },
    fallback: {
      title: 'Fallback',
      description: 'Shown as radios, each revealing its own fields.',
      discriminator: notificationMapping,
      discriminatorDisplay: SchemaDisplayMode.Radio,
      oneOf: notificationVariants,
    },
    alias: {
      title: 'Alias',
      description: 'Optional: switch from null to a string.',
      anyOf: [{ type: 'null' }, { type: 'string' }],
      default: null,
    },
  },
  required: ['notification'],
};

const toolsSchema: JsonSchema = {
  $defs: {
    RestApiTool: {
      title: 'REST API tool',
      type: 'object',
      properties: {
        type: { const: 'rest-api', default: 'rest-api', type: 'string' },
        name: { title: 'Name', type: 'string' },
        url: { title: 'URL', type: 'string' },
      },
      required: ['name', 'url'],
    },
    InternalTool: {
      title: 'Internal tool',
      type: 'object',
      properties: {
        type: { const: 'internal', default: 'internal', type: 'string' },
        name: { title: 'Name', type: 'string' },
      },
      required: ['name'],
    },
  },
  properties: {
    tools: {
      title: 'Tools',
      type: 'array',
      items: {
        oneOf: [
          { $ref: '#/$defs/RestApiTool' },
          { $ref: '#/$defs/InternalTool' },
        ],
        discriminator: {
          propertyName: 'type',
          mapping: {
            'rest-api': '#/$defs/RestApiTool',
            internal: '#/$defs/InternalTool',
          },
        },
      },
    },
  },
};

const mapsSchema: JsonSchema = {
  properties: {
    headers: {
      title: 'Headers',
      description: 'A string-to-string map.',
      type: 'object',
      additionalProperties: { type: 'string' },
      default: { 'x-team': 'platform' },
    },
    metadata: {
      title: 'Metadata',
      description:
        'Free-form values: pick a type per entry. Objects and arrays are edited as JSON.',
      type: 'object',
      additionalProperties: true,
      default: { owner: 'ops', replicas: 2, labels: { tier: 'gold' } },
    },
  },
};

const resourceSchema: JsonSchema = {
  properties: {
    external_service: {
      title: 'External service',
      type: 'string',
      description: 'Options come from `acceptableResourceTypes`.',
      'dial:resource': true,
      acceptableResourceTypes: ['external_services'],
    },
  },
  required: ['external_service'],
};

const quickLinksSchema: JsonSchema = {
  properties: {
    applications: {
      title: 'Applications',
      description: 'Cards on the home page, in this order.',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { title: 'Title', type: 'string' },
          href: { title: 'Link', type: 'string' },
        },
        required: ['title', 'href'],
      },
    },
  },
};

const multilineMeta = { 'dial:widget': SchemaWidget.Textarea };

const announcementSchema: JsonSchema = {
  properties: {
    announcement: {
      title: 'Announcement',
      type: 'object',
      properties: {
        title: { title: 'Title', type: 'string', maxLength: 100 },
        description: {
          title: 'Description',
          type: 'string',
          description: 'Limited HTML: links, bold and italic text.',
          maxLength: 2000,
          'dial:meta': multilineMeta,
        },
        items: {
          title: 'Items',
          type: 'array',
          items: {
            type: 'object',
            properties: {
              description: {
                title: 'Description',
                type: 'string',
                maxLength: 2000,
                'dial:meta': multilineMeta,
              },
            },
          },
        },
      },
    },
    welcomeScreen: {
      title: 'Welcome screen',
      type: 'object',
      properties: {
        description: {
          title: 'Description',
          type: 'string',
          maxLength: 1000,
          'dial:meta': multilineMeta,
        },
      },
    },
  },
};

const longAnnouncement = [
  'Planned maintenance on Saturday from 22:00 to 02:00 UTC.',
  '',
  'During this window conversations stay available read-only, but new messages, file uploads and application runs are paused. Scheduled exports start again once the maintenance ends.',
  '',
  'See <a href="https://example.com/status">the status page</a> for <b>live updates</b>. Contact your administrator if a deadline falls inside the window: they can move it or extend it.',
].join('\n');

const announcementValue = {
  announcement: {
    title: 'Planned maintenance',
    description: longAnnouncement,
    items: [{ description: 'Exports resume automatically.' }],
  },
  welcomeScreen: { description: 'Ask anything about your workspace.' },
};

const LiveSchemaRenderer = (args: SchemaRendererProps) => {
  const [value, setValue] = useState<Record<string, unknown>>({});

  return (
    <div className="flex w-[640px] max-w-full flex-col gap-4">
      <SchemaRenderer
        {...args}
        onDefaultValues={setValue}
        onChange={(next) => {
          setValue(next);
          args.onChange?.(next);
        }}
      />
      <pre className="dial-code-text overflow-auto rounded-lg border border-tertiary bg-layer-sunken p-3 text-secondary">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
};

const meta = {
  title: 'Components_2_0/SchemaRenderer',
  component: SchemaRenderer,
  render: (args) => <LiveSchemaRenderer {...args} />,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Renders a JSON Schema as a form, built only from 2.0 controls. Objects and arrays become collapsible section cards; primitives become `Input`, `Textarea` (a string annotated `"dial:widget": "textarea"`), `NumberInput`, `PasswordInput`, `Select`, `Switch` or `RadioGroup`; values the schema does not describe are edited as JSON in a monospace `Textarea`. The panel under each story shows the live form value.',
      },
    },
  },
  argTypes: {
    schema: { control: 'object', description: 'The root JSON Schema' },
    variant: {
      control: 'select',
      options: Object.values(SchemaRendererVariant),
      description: 'How top-level properties are laid out',
    },
    readonly: { control: 'boolean', description: 'Disables every input' },
    defaultExpanded: {
      control: 'boolean',
      description: 'Initial expanded state of every section',
    },
    skipUntouched: {
      control: 'boolean',
      description: 'Show required errors only after interaction',
    },
    reorderableArrays: {
      control: 'boolean',
      description: 'Show move up and move down buttons on array items',
    },
    defaultValue: { control: 'object', description: 'Initial form value' },
    texts: { control: 'object', description: 'Overrides for visible strings' },
    multilineMinLength: {
      control: 'number',
      description:
        'A string whose maxLength reaches this is multiline without the annotation',
    },
  },
  args: {
    schema: primitivesSchema,
    variant: SchemaRendererVariant.Sections,
    readonly: false,
    defaultExpanded: true,
    skipUntouched: false,
    reorderableArrays: false,
  },
} satisfies Meta<typeof SchemaRenderer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sections: Story = {};

export const Flat: Story = {
  args: { variant: SchemaRendererVariant.Flat },
};

export const FlatSections: Story = {
  args: { variant: SchemaRendererVariant.FlatSections, schema: nestedSchema },
};

export const NestedObjectsAndArrays: Story = {
  args: { schema: nestedSchema, variant: SchemaRendererVariant.Flat },
};

export const OneOfAndAnyOf: Story = {
  args: { schema: unionsSchema, variant: SchemaRendererVariant.Flat },
};

export const ArrayOfVariants: Story = {
  args: {
    schema: toolsSchema,
    defaultValue: {
      tools: [{ type: 'rest-api', name: 'Weather', url: '' }],
    },
  },
};

export const ReorderableArrays: Story = {
  args: {
    schema: quickLinksSchema,
    reorderableArrays: true,
    defaultValue: {
      applications: [
        { title: 'Chat', href: 'https://chat.example.com' },
        { title: 'Models', href: 'https://models.example.com' },
        { title: 'Admin', href: 'https://admin.example.com' },
      ],
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `reorderableArrays`, each array item gets "Move up" and "Move down" buttons next to remove. The first item cannot move up and the last cannot move down. Focus stays on the moved item, and the new position is announced to screen readers. Collapse an item and move it: its state moves with it.',
      },
    },
  },
};

export const KeyValueMaps: Story = {
  args: { schema: mapsSchema },
};

export const ValuesOutsideTheSchema: Story = {
  args: {
    schema: { properties: { name: { title: 'Name', type: 'string' } } },
    defaultValue: { name: 'Legacy app', legacy_options: { retries: 2 } },
  },
  parameters: {
    docs: {
      description: {
        story:
          'A key in the value that the schema does not declare is kept and edited as JSON. Invalid text shows an error and is not propagated until it parses.',
      },
    },
  },
};

export const ResourceOptions: Story = {
  args: {
    schema: resourceSchema,
    variant: SchemaRendererVariant.Flat,
    acceptableResourceTypes: {
      external_services: ['github', 'jira', 'confluence'],
    },
  },
};

export const SkipUntouched: Story = {
  args: { skipUntouched: true, variant: SchemaRendererVariant.Flat },
};

export const ReadOnly: Story = {
  args: {
    readonly: true,
    schema: nestedSchema,
    defaultValue: {
      service: { name: 'Billing', connection: { host: 'billing.internal' } },
      tags: ['internal', 'pci'],
    },
  },
};

export const CustomRenderField: Story = {
  args: {
    variant: SchemaRendererVariant.Flat,
    renderField: (path, _schema, defaultElement) =>
      path.join('.') === 'name' ? (
        <div className="flex flex-col gap-1">
          {defaultElement}
          <span className="dial-tiny-text text-secondary">
            Rendered through `renderField`: the label and error stay, the
            control can be wrapped or replaced.
          </span>
        </div>
      ) : (
        defaultElement
      ),
  },
};

export const MultilineStrings: Story = {
  args: {
    schema: announcementSchema,
    variant: SchemaRendererVariant.Flat,
    defaultValue: announcementValue,
  },
  parameters: {
    docs: {
      description: {
        story:
          'A string whose schema sets `"dial:meta": { "dial:widget": "textarea" }` is a `Textarea` that grows with its text up to 320px, then scrolls; line breaks are kept. A string with `maxLength` shows a `used / maxLength` counter under it, single-line or not; the text comes from `texts.characterCount`. The schema mirrors the DIAL Chat announcement and welcome screen.',
      },
    },
  },
};

export const MultilineByMaxLength: Story = {
  args: {
    schema: {
      properties: {
        welcome: {
          title: 'Welcome message',
          type: 'string',
          maxLength: 1000,
        },
        subtitle: { title: 'Subtitle', type: 'string', maxLength: 120 },
      },
    },
    variant: SchemaRendererVariant.Flat,
    multilineMinLength: 500,
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `multilineMinLength`, a string whose `maxLength` reaches it is multiline without the annotation: here 1000 does, 120 does not. Off by default.',
      },
    },
  },
};

export const CharacterLimit: Story = {
  args: {
    schema: {
      properties: {
        code: { title: 'Short code', type: 'string', maxLength: 8 },
        note: {
          title: 'Release note',
          type: 'string',
          maxLength: 60,
          'dial:meta': multilineMeta,
        },
      },
    },
    variant: SchemaRendererVariant.Flat,
    defaultValue: {
      code: 'RELEASE1',
      note: 'This release note is longer than the sixty characters allowed.',
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'The short code is exactly at its limit; the release note is past it. Typing is never blocked: past the limit the field and its counter turn invalid, and the counter describes the control, so a screen reader reads it on focus. Characters are Unicode code points, as JSON Schema counts them.',
      },
    },
  },
};

export const MultilineReadOnly: Story = {
  args: {
    schema: announcementSchema,
    variant: SchemaRendererVariant.Flat,
    defaultValue: announcementValue,
    readonly: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'A read-only text area is `readonly`, not `disabled`: it stays in the Tab order, so long text can be scrolled with the keyboard, selected and copied, at full text contrast.',
      },
    },
  },
};

export const MultilineRightToLeft: Story = {
  args: {
    schema: {
      properties: {
        description: {
          title: 'תיאור',
          type: 'string',
          maxLength: 1000,
          'dial:meta': multilineMeta,
        },
      },
    },
    variant: SchemaRendererVariant.Flat,
    defaultValue: {
      description:
        'תחזוקה מתוכננת ביום שבת.\nהשיחות יישארו זמינות לקריאה בלבד.',
    },
  },
  render: (args) => (
    <div dir="rtl">
      <LiveSchemaRenderer {...args} />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Under `dir="rtl"` the text area follows the text direction and the counter sits at the inline end, on the left.',
      },
    },
  },
};

/**
 * A language map where `JsonSchemaDef` types `title` as a string: exported
 * schemas carry either, and the renderer shows the `en` text of a map.
 */
const localizedTitle = (texts: Record<string, string>): string =>
  texts as unknown as string;

const fileManagerTabOptions: JsonSchemaDef[] = [
  { const: 'all', title: 'All' },
  { const: 'my_files', title: 'My files' },
  { const: 'shared', title: 'Shared' },
  {
    const: 'organization',
    title: localizedTitle({ en: 'Organization', de: 'Organisation' }),
  },
];

const labelledEnumsSchema: JsonSchema = {
  properties: {
    defaultTab: {
      title: 'Default tab',
      type: 'string',
      oneOf: fileManagerTabOptions,
    },
    availableTabs: {
      title: 'Available tabs',
      type: 'array',
      items: { type: 'string', oneOf: fileManagerTabOptions },
    },
    period: {
      title: 'Spending period',
      type: 'string',
      enumDisplay: SchemaDisplayMode.Radio,
      enumOrientation: SchemaOrientation.Row,
      oneOf: [
        { const: 'daily', title: 'Daily' },
        { const: 'weekly', title: 'Weekly' },
        { const: 'monthly', title: 'Monthly' },
      ],
    },
    priority: {
      title: 'Priority',
      type: 'integer',
      enumDisplay: SchemaDisplayMode.Radio,
      anyOf: [
        { const: 1, title: 'Low', description: 'Runs when the queue is idle.' },
        { const: 2, title: 'Normal' },
        { const: 3, title: 'High', description: 'Runs before other jobs.' },
      ],
    },
    tourTarget: {
      title: 'Tour target',
      type: 'string',
      oneOf: [
        { const: 'chat-input', title: 'Chat input' },
        { const: 'model-selector' },
      ],
    },
  },
};

const labelledEnumsValue = {
  defaultTab: 'organization',
  availableTabs: ['all', 'my_files', 'shared'],
  period: 'monthly',
  priority: 2,
  tourTarget: 'model-selector',
};

export const LabelledEnums: Story = {
  args: {
    schema: labelledEnumsSchema,
    variant: SchemaRendererVariant.Flat,
    defaultValue: labelledEnumsValue,
  },
  parameters: {
    docs: {
      description: {
        story:
          'A `oneOf` or `anyOf` whose branches are all `const` values is an enum with labels: it renders as the enum `Select`, or a radio group with `enumDisplay: "radio"`, and each option shows its branch `title`. The value stays the `const` with its type, so picking "High" writes the number `3`. A language-map title shows its `en` text ("Organization"), a branch `description` shows under its option, and a branch without a title shows its value ("model-selector"). Array items with such a schema get the same labelled select.',
      },
    },
  },
};

export const LabelledEnumsReadOnly: Story = {
  args: {
    schema: labelledEnumsSchema,
    variant: SchemaRendererVariant.Flat,
    defaultValue: labelledEnumsValue,
    readonly: true,
  },
};

const deploymentRegions = [
  'eu-west',
  'eu-central',
  'eu-north',
  'us-east',
  'us-west',
  'ca-central',
  'ap-south',
  'ap-southeast',
  'ap-northeast',
  'sa-east',
];

const enumArraysSchema: JsonSchema = {
  properties: {
    'fileManager.availableTabs': {
      title: 'Available tabs',
      description:
        'Tabs shown in the file manager. The order does not matter: Chat sorts them.',
      type: 'array',
      minItems: 1,
      maxItems: 4,
      uniqueItems: true,
      items: { type: 'string', oneOf: fileManagerTabOptions },
    },
    regions: {
      title: 'Deployment regions',
      type: 'array',
      maxItems: 3,
      uniqueItems: true,
      items: { type: 'string', enum: deploymentRegions },
    },
    'accountMenu.order': {
      title: 'Account menu order',
      description: 'The entries show in the order chosen here.',
      type: 'array',
      minItems: 2,
      uniqueItems: true,
      items: {
        type: 'string',
        oneOf: [
          { const: 'profile', title: 'Profile' },
          { const: 'settings', title: 'Settings' },
          { const: 'help', title: 'Help' },
          { const: 'logout', title: 'Log out' },
        ],
      },
      'dial:meta': { 'dial:ordered': true },
    },
  },
};

const enumArraysValue = {
  'fileManager.availableTabs': ['all', 'my_files'],
  regions: ['eu-west', 'us-east'],
  'accountMenu.order': ['settings', 'profile', 'logout'],
};

export const UniqueEnumArrays: Story = {
  args: {
    schema: enumArraysSchema,
    variant: SchemaRendererVariant.Flat,
    defaultValue: enumArraysValue,
  },
  parameters: {
    docs: {
      description: {
        story:
          'An array with `uniqueItems: true` whose `items` is an enum (or labelled `const` options) is one control that cannot pick a value twice: checkboxes for up to 8 options, a searchable multi-select for more. `minItems` / `maxItems` show as a caption (`texts.selectionCount*`); once the array is full the other choices are disabled, and below `minItems` the field turns invalid without blocking the edit. The value follows the order of the options, unless the array sets `"dial:meta": { "dial:ordered": true }`: then it keeps the order the values were chosen in, shown in a list with "Move up" and "Move down" buttons. The first schema mirrors DIAL Chat `fileManager.availableTabs`.',
      },
    },
  },
};

export const UniqueEnumArraysLimits: Story = {
  args: {
    schema: enumArraysSchema,
    variant: SchemaRendererVariant.Flat,
    defaultValue: {
      'fileManager.availableTabs': [],
      regions: ['eu-west', 'us-east', 'ap-south'],
      'accountMenu.order': ['help'],
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Available tabs is below `minItems` and the account menu has fewer entries than its minimum: both captions turn into errors. The regions are full at `maxItems`, so the other regions are disabled until one is removed.',
      },
    },
  },
};

export const UniqueEnumArraysReadOnly: Story = {
  args: {
    schema: enumArraysSchema,
    variant: SchemaRendererVariant.Flat,
    defaultValue: enumArraysValue,
    readonly: true,
  },
};

export const UniqueEnumArraysRightToLeft: Story = {
  args: {
    schema: {
      properties: {
        tabs: {
          title: 'לשוניות זמינות',
          type: 'array',
          minItems: 1,
          maxItems: 4,
          uniqueItems: true,
          items: {
            type: 'string',
            oneOf: [
              { const: 'all', title: 'הכול' },
              { const: 'my_files', title: 'הקבצים שלי' },
              { const: 'shared', title: 'משותף' },
              { const: 'organization', title: 'ארגון' },
            ],
          },
          'dial:meta': { 'dial:ordered': true },
        },
      },
    },
    variant: SchemaRendererVariant.Flat,
    defaultValue: { tabs: ['shared', 'all'] },
    texts: {
      selectionCountRange: 'בחרו {min} עד {max}',
      selectionOrderLabel: 'סדר',
      moveItemUpAriaLabel: 'העברה למעלה',
      moveItemDownAriaLabel: 'העברה למטה',
    },
  },
  render: (args) => (
    <div dir="rtl">
      <LiveSchemaRenderer {...args} />
    </div>
  ),
};
