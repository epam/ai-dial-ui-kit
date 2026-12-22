export enum SchemaRendererVariant {
  Sections = 'sections',
  Flat = 'flat',
  FlatSections = 'flat-sections',
}

export enum SchemaDisplayMode {
  Select = 'select',
  Radio = 'radio',
}

/**
 * The control a string property asks for under `dial:meta`, with
 * `"dial:widget": "textarea"`.
 */
export enum SchemaWidget {
  /** A multiline text area that grows with its content, then scrolls. */
  Textarea = 'textarea',
}

export enum SchemaOrientation {
  Row = 'row',
  Column = 'column',
}

export enum JsonSchemaType {
  String = 'string',
  Number = 'number',
  Integer = 'integer',
  Boolean = 'boolean',
  Object = 'object',
  Array = 'array',
  Null = 'null',
}
