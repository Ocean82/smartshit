import { describe, it, expect } from 'vitest';
import type { ExecutionContext } from '@/agent/executor';
import type { CellFormat } from '@/types';
import { ALL_TEMPLATE_SPECS, TEMPLATE_SPECS, executeTemplateTool, hasTemplateSpec } from './index';
import { templates as galleryTemplates } from '@/data/templates';
import { TEMPLATE_TOOL_NAMES } from '@shared/toolRegistry';

// The spec files were generated from (and verified byte-for-byte against) the
// old executeTemplateAction switch in useStore.ts before it was deleted.

type Op =
  | { op: 'bulk'; cells: Record<string, { value: string | number | boolean | null; formula?: string }> }
  | { op: 'fmt'; id: string; format: Partial<CellFormat> };

function makeRecorder() {
  const ops: Op[] = [];
  const ctx = {
    bulkSetCells: (cells: Op extends { cells: infer C } ? C : never) => ops.push({ op: 'bulk', cells }),
    setCellFormat: (id: string, format: Partial<CellFormat>) => ops.push({ op: 'fmt', id, format }),
  } as unknown as ExecutionContext;
  return { ops, ctx };
}

describe('template registry', () => {
  it('contains 134 data templates with unique tool names', () => {
    expect(ALL_TEMPLATE_SPECS.length).toBe(134);
    expect(Object.keys(TEMPLATE_SPECS).length).toBe(134);
  });

  it('every spec has cells and a label', () => {
    for (const spec of ALL_TEMPLATE_SPECS) {
      expect(Object.keys(spec.cells).length, spec.tool).toBeGreaterThan(0);
      expect(spec.label.length, spec.tool).toBeGreaterThan(0);
    }
  });

  it('per-template structure summary (regression snapshot)', () => {
    const summary = Object.fromEntries(
      ALL_TEMPLATE_SPECS.map((s) => [
        s.tool,
        {
          cells: Object.keys(s.cells).length,
          formatSteps: s.formats.length,
          formattedCells: s.formats.reduce((n, f) => n + f.ids.length, 0),
        },
      ]),
    );
    expect(summary).toMatchSnapshot();
  });

  it('every spec tool is registered in shared TEMPLATE_TOOL_NAMES', () => {
    for (const spec of ALL_TEMPLATE_SPECS) {
      expect(TEMPLATE_TOOL_NAMES, spec.tool).toContain(spec.tool);
    }
  });

  it('every gallery template tool resolves to a spec or handler', () => {
    const handlers = new Set(['create_chart', 'clean_sheet_data', 'analyze_data']);
    for (const t of galleryTemplates) {
      for (const tool of t.tools) {
        expect(hasTemplateSpec(tool) || handlers.has(tool), `${t.id}: ${tool}`).toBe(true);
      }
    }
  });

  it('uses only the design-system palette for fills and font colors', () => {
    const allowed = new Set(['#1E3A8A', '#FFFFFF', '#EFF6FF', '#E2E8F0', '#DBEAFE', '#F8FAFC', '#1D4ED8', '#64748B'])
    for (const spec of ALL_TEMPLATE_SPECS) {
      for (const step of spec.formats) {
        if (step.format.bgColor) expect(allowed.has(step.format.bgColor), `${spec.tool} bgColor ${step.format.bgColor}`).toBe(true)
        if (step.format.fontColor) expect(allowed.has(step.format.fontColor), `${spec.tool} fontColor ${step.format.fontColor}`).toBe(true)
      }
    }
  })

  it('declares column widths and a frozen header row for every spec', () => {
    for (const spec of ALL_TEMPLATE_SPECS) {
      expect(spec.columnWidths && Object.keys(spec.columnWidths).length > 0, spec.tool).toBe(true)
      expect(spec.frozenRows, spec.tool).toBeGreaterThanOrEqual(1)
    }
  })

  it('contains no *100 percent-hack formulas', () => {
    for (const spec of ALL_TEMPLATE_SPECS) {
      for (const [id, cell] of Object.entries(spec.cells)) {
        if (cell.formula) expect(cell.formula, `${spec.tool} ${id}`).not.toMatch(/\*100\s*$/)
      }
    }
  })

  it('executeTemplateTool fails cleanly for unknown tools', () => {
    const { ctx } = makeRecorder();
    const result = executeTemplateTool('create_nonexistent', {}, ctx);
    expect(result.success).toBe(false);
    expect(result.modified).toBe(0);
  });
});
