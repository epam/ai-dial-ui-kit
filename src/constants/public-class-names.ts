export const DIAL_KIT_CLASS = {
  /* ── Feedback and status ───────────────────────────────────────────────── */
  /** The `role="status"` root of a `Spinner`. */
  spinner: 'dial-kit-spinner',
  /**
   * The outermost element of a `ProgressBar`: the box wrapping its label,
   * track and readout — or the track itself, which is the root when the bar
   * has neither.
   */
  progressBar: 'dial-kit-progress-bar',
  /** The root of a `Skeleton`, wrapping its avatar and text rows. */
  skeleton: 'dial-kit-skeleton',
  /**
   * The `aria-busy` container of a `SkeletonShimmer`: the box that clips the
   * shimmer band and holds the skeleton placeholders. Its `label` live region
   * is a sibling, not a child.
   */
  skeletonShimmer: 'dial-kit-skeleton-shimmer',
  /** The decorative icon-and-text row of a `SkeletonListRow`. */
  skeletonListRow: 'dial-kit-skeleton-list-row',
  /**
   * The `Notification` surface. Present on every wrapper too — the toast and
   * section-message variants of error, info, success, warning, loading and
   * general all render this component.
   */
  notification: 'dial-kit-notification',
  /** The empty-state root of `NoDataContent`. */
  noDataContent: 'dial-kit-no-data-content',
  /** The `section` root of a `LoginScreen`. */
  loginScreen: 'dial-kit-login-screen',
  /** The `section` root of a `StateScreen`. */
  stateScreen: 'dial-kit-state-screen',
  /**
   * The always-mounted wrapper of a `LiveRegion` — also the wrapper `CaptionText`
   * and `ErrorText` render when given `announce`.
   */
  liveRegion: 'dial-kit-live-region',
  /** The `role="status"` panel of a `TransferQueue`: header, rows and aggregate bar. */
  transferQueue: 'dial-kit-transfer-queue',

  /* ── Text ──────────────────────────────────────────────────────────────── */
  /** The text element of a `Highlight`, which renders the matched query. */
  highlight: 'dial-kit-highlight',
  /** The caption line under a field, rendered by `CaptionText`. */
  captionText: 'dial-kit-caption-text',
  /**
   * A caption in its error variant — what `ErrorText` renders. Additive to
   * `captionText`, since one component draws both.
   */
  errorText: 'dial-kit-error-text',
  /** The `Label` root, which wraps the `label` element and its info button. */
  label: 'dial-kit-label',
  /** The root of a `LabelledText`, wrapping its caption and value. */
  labelledText: 'dial-kit-labelled-text',

  /* ── Containers ────────────────────────────────────────────────────────── */
  /** The `ol` root of a `Steps`, holding one button per step. */
  steps: 'dial-kit-steps',
  /** The root of an `AnalyticsCard`: the box holding its title, value and description. */
  analyticsCard: 'dial-kit-analytics-card',
  /** The root of an `AnalyticsBar`: the title row and track, stacked or inline. */
  analyticsBar: 'dial-kit-analytics-bar',
  /** The root of an `AnalyticsBarGroup`: its accordion, header and bars. */
  analyticsBarGroup: 'dial-kit-analytics-bar-group',
  /** The root of an `AnalyticsHistogram`: its title, axis and columns. */
  analyticsHistogram: 'dial-kit-analytics-histogram',
  /** The `article` element of a `CardShell`. */
  cardShell: 'dial-kit-card-shell',
  /** The `aside` element of a `CollapsibleSidebar`. */
  collapsibleSidebar: 'dial-kit-collapsible-sidebar',
  /** The content box inside a `ResizableContainer`'s resize frame. */
  resizableContainer: 'dial-kit-resizable-container',
  /** The `role="separator"` element of a `ResizeHandle`. */
  resizeHandle: 'dial-kit-resize-handle',
  /**
   * The `role="dialog"` panel of a `Popup`. Its backdrop is reached through
   * `overlayClassName`.
   */
  popup: 'dial-kit-popup',
  /** The `role="dialog"` panel of a `BottomSheet`. */
  bottomSheet: 'dial-kit-bottom-sheet',
  /**
   * The backdrop of a `BottomSheet`: the portalled, scroll-locking layer on
   * `z-popup` that holds the panel.
   */
  bottomSheetOverlay: 'dial-kit-bottom-sheet-overlay',
  /** The `role="dialog"` panel of a `SideDrawer`, open or closed. */
  sideDrawer: 'dial-kit-side-drawer',
  /** The `Popup` panel of a `ConfirmationPopup`, additive to `popup`. */
  confirmationPopup: 'dial-kit-confirmation-popup',
  /** The root of an `Accordion`. */
  accordion: 'dial-kit-accordion',
  /** The breadcrumb root of a `FolderPath`. */
  folderPath: 'dial-kit-folder-path',
  /** The `nav` element of a `Breadcrumbs` trail. */
  breadcrumbs: 'dial-kit-breadcrumbs',
  /**
   * One segment of a `Breadcrumbs` trail: the link, button or plain span that
   * draws the label — not the `li`, which also holds the separator after it.
   */
  breadcrumbsItem: 'dial-kit-breadcrumbs-item',

  /* ── Menus and overlays ────────────────────────────────────────────────── */
  /**
   * The trigger wrapper of a `Dropdown`. Its floating panel is reached through
   * `listClassName`.
   */
  dropdown: 'dial-kit-dropdown',
  /**
   * The `role="none"` item list inside a dropdown overlay — the box that holds
   * the rows and owns their vertical padding. Present in both generations, and
   * on a submenu's own list. It is *not* the floating panel.
   */
  dropdownList: 'dial-kit-dropdown-list',
  /** The search row above the item list of a `searchable` `Dropdown`. */
  dropdownSearch: 'dial-kit-dropdown-search',
  /**
   * One row of a floating overlay: a dropdown item, a `Select` option, a
   * submenu trigger, or a submenu child. It sits on the element that draws the
   * row box — so on the wrapper, not the inner button, for a row that has a
   * `rightControl` beside it.
   */
  menuItem: 'dial-kit-menuitem',
  /**
   * The trailing check of a chosen `MenuItemMark.Check` row. Decorative, like
   * the glyph itself — the row's `aria-checked` / `aria-selected` carries the
   * state.
   */
  menuItemCheck: 'dial-kit-menuitem-check',
  /** The trigger button of a `UserMenu`: the avatar, and the name unless `compact`. */
  userMenu: 'dial-kit-user-menu',
  /** The floating panel of an open `UserMenu`, which holds its header and rows. */
  userMenuPanel: 'dial-kit-user-menu-panel',
  /** The bubble of a `Tooltip`, rendered by `TooltipContent` into a portal. */
  tooltip: 'dial-kit-tooltip',
  /** The panel of an `InteractiveTooltip` — the one whose content takes focus. */
  interactiveTooltip: 'dial-kit-interactive-tooltip',
  /** The text element of an `EllipsisTooltip`, which is also its trigger. */
  ellipsisTooltip: 'dial-kit-ellipsis-tooltip',

  /* ── Fields ────────────────────────────────────────────────────────────── */
  /** The `Search` field, additive to the `dial-kit-input` its `Input` carries. */
  search: 'dial-kit-search',
  /** The `PasswordInput` field, additive to `dial-kit-input`. */
  passwordInput: 'dial-kit-password-input',
  /** The `NumberInput` field, additive to `dial-kit-input`. */
  numberInput: 'dial-kit-number-input',
  /** The `TagInput` field, additive to `dial-kit-input`. */
  tagInput: 'dial-kit-tag-input',
  /** The `AutocompleteTagInput` field, additive to `dial-kit-input`. */
  autocompleteTagInput: 'dial-kit-autocomplete-tag-input',
  /** The root of a `Select`, wrapping its label, field and caption. */
  select: 'dial-kit-select',
  /** The trigger button of an `InlineSelect`. */
  inlineSelect: 'dial-kit-inline-select',
  /** The root of a `Calendar`, wrapping its label and date field. */
  calendar: 'dial-kit-calendar',
  /** The root of a `SchemaRenderer`, wrapping its top-level sections or fields. */
  schemaRenderer: 'dial-kit-schema-renderer',
  /**
   * The card of one collapsible `SchemaRenderer` section, at any depth: a
   * top-level property, a nested object or array, an array item, or a
   * key-value entry holding an object.
   */
  schemaRendererSection: 'dial-kit-schema-renderer-section',
  /** The drop area of a `FileDropzone`. */
  fileDropzone: 'dial-kit-file-dropzone',
  /**
   * The root of a `FileIcon`, wrapping the file or folder glyph (or
   * its spinner while loading) and the shared badge.
   */
  fileIcon: 'dial-kit-file-icon',
  /** The row of a `FileName`: its type icon, the name and any details. */
  fileName: 'dial-kit-file-name',
  /** The `FileName` row of a `FolderName`, additive to `fileName`. */
  folderName: 'dial-kit-folder-name',
  /**
   * The `role="img"` badge of a `SharedEntityIndicator` — standalone, or the
   * shared badge a `FileIcon` draws over its glyph.
   */
  sharedEntityIndicator: 'dial-kit-shared-entity-indicator',
  /** The root of a `Badge`: the label box, with its icon when it has one. */
  badge: 'dial-kit-badge',
  /** The root of an `Avatar`: the image, or the initials box that replaces it. */
  avatar: 'dial-kit-avatar',
  /** The root row of an `EntityIdentity`: its icon, type label, name and version. */
  entityIdentity: 'dial-kit-entity-identity',
  /** The bordered card of a `SelectedEntityCard`, not the wrapper that also holds its error. */
  selectedEntityCard: 'dial-kit-selected-entity-card',
  /** The `section` root of a `FormSection`: its heading row, description and content. */
  formSection: 'dial-kit-form-section',

  /* ── Controls ──────────────────────────────────────────────────────────── */
  /** The row of a `Switch`: the control and its label. */
  switch: 'dial-kit-switch',
  /** The row of a `Checkbox`: the box and its label. */
  checkbox: 'dial-kit-checkbox',
  /** The decorative box a `CheckboxBox` draws, in a checkbox or a menu row. */
  checkboxBox: 'dial-kit-checkbox-box',
  /** The row of a `Radio`: the circle and its label. */
  radio: 'dial-kit-radio',
  /** The root of a `RadioGroup`, wrapping its label and its radios. */
  radioGroup: 'dial-kit-radio-group',
  /**
   * The root of a `RadioGroupPopupField`, wrapping its label and the collapsed
   * field that opens the group.
   */
  radioGroupPopupField: 'dial-kit-radio-group-popup-field',
  /** The `role="radiogroup"` track of a `SegmentedControl`. */
  segmentedControl: 'dial-kit-segmented-control',
  /** One segment of a `SegmentedControl`. */
  segmentedControlItem: 'dial-kit-segmented-control-item',
  /**
   * The outermost element of a `Tabs`: the box wrapping its heading and tab
   * list — or the `role="tablist"` itself, which is the root when the tabs
   * carry no `sectionLabel`.
   */
  tabs: 'dial-kit-tabs',
  /**
   * The `role="tablist"` holding the tabs, in either orientation. Additive to
   * `tabs` when there is no heading above it, since one element is then both.
   */
  tabList: 'dial-kit-tab-list',
  /**
   * One tab inside `Tabs`, in either orientation. The selected tab of a
   * horizontal row keeps its own `dial-kit-tab-selected-underline`.
   */
  tab: 'dial-kit-tab',
  /**
   * The selected tab, additive to `tab`. A horizontal row draws its selection
   * with `dial-kit-tab-selected-underline`, which carries the gradient rule;
   * this one carries no declarations and marks the selected tab in either
   * orientation.
   */
  tabSelected: 'dial-kit-tab-selected',
  /** The `sectionLabel` heading above a `Tabs`. Absent when there is none. */
  tabsSectionLabel: 'dial-kit-tabs-section-label',
  /**
   * The `role="group"` row of a `FilterChips`. Its chips are `Tag` pills, so
   * they carry `dial-kit-tag` and have no entry of their own.
   */
  filterChips: 'dial-kit-filter-chips',
  /** A `Tag` pill, wherever it is rendered — including a `TagInput`'s rows. */
  tag: 'dial-kit-tag',
  /**
   * A `ToggleIconButton`, additive to the `dial-kit-base-icon-button` it
   * already carries.
   */
  toggleIconButton: 'dial-kit-toggle-icon-button',
  /** The `<button aria-pressed>` of a `ToggleChip`. */
  toggleChip: 'dial-kit-toggle-chip',
  /** A `CloseButton`, additive to `dial-kit-base-icon-button`. */
  closeButton: 'dial-kit-close-button',
  /** An `InfoButton`, additive to `dial-kit-base-icon-button`. */
  infoButton: 'dial-kit-info-button',
  /**
   * The wrapper of a `ButtonDropdown` — its trigger carries
   * `dial-kit-base-button`.
   */
  buttonDropdown: 'dial-kit-button-dropdown',
} as const;
