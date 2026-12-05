export type SmartIntentType =
  | 'expense'
  | 'task'
  | 'assignment'
  | 'habit_checkin'
  | 'focus_log'
  | 'project'
  | 'idea'
  | 'navigate'
  | 'query'
  | 'unknown';

export type SmartQueryFunctionName =
  | 'spendByCategory'
  | 'dueThisWeek'
  | 'habitStreak'
  | 'focusTimeThisWeek'
  | 'allowanceRemaining';

export type SmartNavigateTarget =
  | 'assignments'
  | 'projects'
  | 'expenses'
  | 'ideas'
  | 'habits'
  | 'dashboard'
  | 'tasks'
  | 'focus';

export const SMART_NAVIGATE_ROUTES: Record<SmartNavigateTarget, string> = {
  assignments: '/assignments',
  projects: '/projects',
  expenses: '/finances',
  ideas: '/notes',
  habits: '/habits',
  dashboard: '/dashboard',
  tasks: '/tasks',
  focus: '/focus',
};

export type SmartEditableField =
  | 'amount'
  | 'category'
  | 'note'
  | 'title'
  | 'date'
  | 'time'
  | 'course'
  | 'dueDate'
  | 'habit'
  | 'minutes'
  | 'estimated_minutes'
  | 'label'
  | 'name'
  | 'text'
  | 'target';

export interface SmartIntentFields {
  amount?: number | null;
  category?: string | null;
  categoryId?: string | null;
  note?: string | null;
  title?: string | null;
  date?: string | null;
  time?: string | null;
  course?: string | null;
  dueDate?: string | null;
  habit?: string | null;
  minutes?: number | null;
  estimated_minutes?: number | null;
  label?: string | null;
  name?: string | null;
  description?: string | null;
  text?: string | null;
  target?: string | null;
  queryFn?: SmartQueryFunctionName | null;
  queryCategory?: string | null;
  queryHabit?: string | null;
  queryPeriod?: 'today' | 'week' | 'month' | null;
  queryAnswer?: string | null;
}

export interface SmartIntent {
  id: string;
  idempotencyKey?: string;
  type: SmartIntentType;
  confidence: number;
  fields: SmartIntentFields;
  missing: SmartEditableField[];
  matchedId?: string | null;
}

export interface SmartContextOption {
  id: string;
  name: string;
  extra?: string | null;
}

export interface SmartInputClientContext {
  todayDate: string;
  categories: SmartContextOption[];
  habits: SmartContextOption[];
  projects: SmartContextOption[];
  assignments: SmartContextOption[];
  tasks: SmartContextOption[];
}

export type SmartInputFailureReason =
  | 'no_key'
  | 'model_error'
  | 'schema_invalid'
  | 'timeout'
  | 'rate_limited'
  | 'context_error'
  | 'unauthorized';

export interface SmartInputApiResponse {
  intents: SmartIntent[];
  todayDate?: string;
  reason?: SmartInputFailureReason;
  error?: string;
  debug?: {
    model: string;
    rawText?: string;
  };
}

export interface SmartUndoToken {
  type:
    | 'expense'
    | 'task'
    | 'assignment_create'
    | 'assignment_update'
    | 'habit_toggle'
    | 'habit_create'
    | 'focus_log'
    | 'project_create'
    | 'project_update'
    | 'idea';
  entityId: string;
  secondaryId?: string | null; // e.g., newly created categoryId or date
  previousData?: Record<string, unknown>;
}

export interface SmartCommitResult {
  success: boolean;
  error?: string;
  savedCount: number;
  summary: string;
  undoTokens: SmartUndoToken[];
  affectedModules: SmartIntentType[];
}

export const DEFAULT_EXPENSE_CATEGORY_SUGGESTIONS = [
  'Grocery',
  'Food & Canteen',
  'Vegetable',
  'Transport & Commute',
  'Books & Study Supplies',
  'Subscriptions',
  'Entertainment & Hanging Out',
  'Personal & Misc',
] as const;

export const SMART_INPUT_HINT =
  'Try: 500 ki sabji li · DBMS assignment kal tak · gym kiya aaj';
